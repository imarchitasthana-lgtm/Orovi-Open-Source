"""Alembic environment.

Resolves the migration target from ``Settings`` (see :func:`_resolve_url`)
and keeps secrets out of ``alembic.ini``.

The target database follows ``PRIMARY_STORAGE``: ``supabase`` migrates
Postgres (configured by ``POSTGRES_URL``), anything else migrates the
local SQLite file (``DATABASE_URL``). The two are deliberately separate
variables; see :func:`_resolve_url`.

Both online and offline migrations are supported. SQLite is rendered
in batch mode so ``ALTER TABLE`` operations work without a native
SQLite limitation work-around. This is the schema-evolution
authoritative path; ``Database.create_tables()`` remains as a fast
dev/test convenience.
"""

from __future__ import annotations

import logging
import os
import sys
from logging.config import fileConfig

from sqlalchemy import create_engine, pool

from alembic import context

# Make the orovi package importable regardless of where alembic
# was invoked from. ``alembic.ini`` sets ``prepend_sys_path = src``,
# but we belt-and-brace it here so a manual invocation still works.
_HERE = os.path.dirname(os.path.abspath(__file__))
_SRC = os.path.abspath(os.path.join(_HERE, "..", "src"))
if _SRC not in sys.path:
    sys.path.insert(0, _SRC)

# Importing the models package triggers registration of every ORM
# class with ``Base.metadata`` so autogenerate sees them.
import orovi.infrastructure.database.models  # noqa: E402,F401
from orovi.config import get_settings  # noqa: E402
from orovi.infrastructure.database.migration_urls import normalize_migration_url  # noqa: E402
from orovi.infrastructure.database.models.base import Base  # noqa: E402

config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name)


def _redact(url: str) -> str:
    """Hide the password in a DSN before it reaches logs."""

    if "@" not in url:
        return url
    scheme, _, remainder = url.partition("://")
    credentials, _, location = remainder.rpartition("@")
    user = credentials.partition(":")[0]
    return f"{scheme}://{user}:***@{location}"


def _resolve_url() -> str:
    """Resolve the migration target, failing closed.

    ``DATABASE_URL`` points at the *local SQLite* database — it is the
    offline cache and sync queue, not the primary store. Using it as the
    migration target while ``PRIMARY_STORAGE=supabase`` is exactly how
    this repository ended up with a hosted Postgres schema frozen two
    revisions behind while ``alembic upgrade head`` kept reporting
    success against a file on disk (docs/OROVI-AUDIT.md C-1).

    Resolution order:

    1. ``ALEMBIC_DATABASE_URL`` — explicit override for one-off work
       against a scratch database.
    2. ``PRIMARY_STORAGE=supabase`` → the Postgres DSN from
       :attr:`Settings.resolved_postgres_url`. If none can be resolved
       this raises rather than silently migrating SQLite.
    3. Otherwise ``DATABASE_URL`` (SQLite).
    """

    override = os.environ.get("ALEMBIC_DATABASE_URL")
    if override:
        return override

    settings = get_settings()
    if settings.uses_supabase:
        url = settings.resolved_postgres_url
        if not url:
            raise RuntimeError(
                "PRIMARY_STORAGE=supabase but no Postgres URL could be resolved, "
                "so the migration target is unknown. Set POSTGRES_URL to the "
                "project's connection string (Supabase dashboard -> Database -> "
                "Connection string -> URI), or set PRIMARY_STORAGE=local for an "
                "intentional SQLite migration. Refusing to fall back to "
                "DATABASE_URL=" + settings.database_url + " because migrating the "
                "wrong database is silent and destructive."
            )
        return url

    return os.environ.get("DATABASE_URL") or settings.database_url


_resolved_url = normalize_migration_url(_resolve_url())
logging.getLogger("alembic.env").info(
    "alembic: migrating %s (PRIMARY_STORAGE=%s)",
    _redact(_resolved_url),
    get_settings().primary_storage,
)
# Deliberately NOT routed through ``config.set_main_option``: Alembic
# stores options in a ConfigParser, which ``%``-interpolates on read and
# mangles percent-encoded passwords — routine in a Supabase pooler DSN.
# The resolved URL is passed straight to the engine instead.
target_metadata = Base.metadata
is_sqlite = _resolved_url.startswith("sqlite")

# Tables whose shape is owned by a Supabase CLI migration rather than by
# Alembic. ``beta_waitlist`` is created by
# ``supabase/migrations/20260915224123_beta_waitlist.sql`` and uses
# ``citext`` for case-insensitive email uniqueness; letting autogenerate
# "correct" it to the ORM's ``Text`` would silently drop that guarantee.
# Excluding it keeps ``alembic check`` usable as a drift gate for the
# tables Alembic does own.
SUPABASE_MANAGED_TABLES = frozenset({"beta_waitlist"})

# SQLite FTS5 creates ``journal_entries_fts`` and six shadow tables
# (``*_data``, ``*_idx``, ``*_content``, ``*_docsize``, ``*_config``) plus
# triggers that keep the index updated. They are search infrastructure the
# ORM deliberately does not model, and autogenerate would otherwise propose
# dropping all of them — killing journal full-text search on SQLite.
SQLITE_ONLY_PREFIXES = ("journal_entries_fts",)


def include_object(
    obj: object,
    name: str | None,
    type_: str,
    reflected: bool,
    compare_to: object,
) -> bool:
    """Limit autogenerate to the schema Alembic is authoritative for.

    Uses ``include_object`` rather than ``include_name``: the latter is
    only consulted while *reflecting* the database, so excluding a table
    that also has an ORM model makes autogenerate conclude the table is
    missing and emit a ``create_table`` for it.
    """

    # PostgreSQL-only search projection maintained by the dedicated migration.
    # It is intentionally absent from the portable SQLite ORM model.
    table_name = getattr(getattr(obj, "table", None), "name", None)
    if table_name == "journal_entries" and (
        (type_ == "column" and name == "content_tsv")
        or (type_ == "index" and name == "journal_entries_content_tsv_idx")
    ):
        return False
    if type_ == "table" and name in SUPABASE_MANAGED_TABLES:
        return False
    if type_ == "table" and name is not None and name.startswith(SQLITE_ONLY_PREFIXES):
        return False
    return True


def compare_type(
    context: object,
    inspected_column: object,
    metadata_column: object,
    inspected_type: object,
    metadata_type: object,
) -> bool | None:
    """Suppress one type comparison that must not be "corrected".

    ``journal_entries.revision_id`` is ``BIGINT`` in SQLite and ``Integer``
    in the model. Both map to the same SQLite storage class, and applying
    the change requires a batch table rewrite — which would drop the table
    and with it the ``journal_fts_*`` triggers, silently breaking journal
    search on SQLite. PostgreSQL does get the real type change (see the
    reconcile migration); here the difference is invisible.

    Returns ``None`` to defer to Alembic's default comparison everywhere
    else.
    """

    column_name = getattr(inspected_column, "name", None)
    if column_name == "revision_id":
        return False
    return None


def run_migrations_offline() -> None:
    """Emit SQL to stdout without an open connection."""

    context.configure(
        url=_resolved_url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        render_as_batch=is_sqlite,
        include_object=include_object,
        compare_type=compare_type,
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Run migrations against a live database engine."""

    connectable = create_engine(_resolved_url, poolclass=pool.NullPool)
    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            render_as_batch=connection.dialect.name == "sqlite",
            include_object=include_object,
            compare_type=compare_type,
        )
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
