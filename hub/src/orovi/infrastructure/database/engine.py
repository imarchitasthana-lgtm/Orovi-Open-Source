"""SQLAlchemy database engine and session management."""

from collections.abc import Generator
from contextlib import contextmanager
from typing import Any

from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, sessionmaker

from orovi.config import get_logger
from orovi.infrastructure.database.models.base import Base

logger = get_logger(__name__)


JOURNAL_FTS_INDEX_DDL: tuple[str, ...] = (
    # Internal-content FTS5. The base table's PK is UUID; we cannot
    # use FTS5's ``content='...' content_rowid='...'`` external
    # content mode (which requires an INTEGER rowid column), so
    # FTS5 stores its own copy of (entry_id, date, content). Triggers
    # below keep the FTS rows in sync at the moment the base row
    # changes.
    """
    CREATE VIRTUAL TABLE IF NOT EXISTS journal_entries_fts USING fts5(
        entry_id UNINDEXED,
        date UNINDEXED,
        content,
        tokenize='unicode61'
    )
    """,
    # ``AFTER INSERT`` — every new row seeds its FTS mirror. The
    # base row's PK (UUID) is the FTS join key.
    """
    CREATE TRIGGER IF NOT EXISTS journal_fts_insert AFTER INSERT ON journal_entries BEGIN
        INSERT INTO journal_entries_fts(entry_id, date, content)
        VALUES (new.id, new.entry_date, new.content);
    END;
    """,
    # ``AFTER UPDATE`` — content changes invalidate the old FTS row,
    # so we delete-then-insert rather than upserting.
    """
    CREATE TRIGGER IF NOT EXISTS journal_fts_update AFTER UPDATE ON journal_entries BEGIN
        DELETE FROM journal_entries_fts WHERE entry_id = old.id;
        INSERT INTO journal_entries_fts(entry_id, date, content)
        VALUES (new.id, new.entry_date, new.content);
    END;
    """,
    # ``AFTER DELETE`` — purges the FTS mirror. NOTE: this fires on
    # hard DELETE, not on ``deleted_at`` soft-update; the Sync
    # Engine treats soft-deletes as live rows in the base table
    # and the ``list`` path filters ``deleted_at IS NULL`` on the
    # JOIN clause.
    """
    CREATE TRIGGER IF NOT EXISTS journal_fts_delete AFTER DELETE ON journal_entries BEGIN
        DELETE FROM journal_entries_fts WHERE entry_id = old.id;
    END;
    """,
)


class Database:
    """Manages the SQLAlchemy engine and sessions."""

    def __init__(self, database_url: str) -> None:
        self.database_url = database_url
        connect_args: dict[str, Any] = {}
        if database_url.startswith("sqlite"):
            connect_args["check_same_thread"] = False
        self.engine = create_engine(
            database_url,
            connect_args=connect_args,
            echo=False,
            future=True,
        )
        self.SessionLocal = sessionmaker(bind=self.engine, autoflush=False, autocommit=False)

    def create_tables(self) -> None:
        # Import models so they register with Base.metadata.
        import orovi.infrastructure.database.models  # noqa: F401

        Base.metadata.create_all(bind=self.engine)
        # The FTS5 virtual table + sync triggers are not declared
        # via SQLAlchemy ORM (FTS5 is a SQLite-specific feature
        # with no schema typing), so ``Base.metadata.create_all``
        # skips them. Bootstrap the index idempotently here so the
        # application can boot without running the alembic chain
        # (dev/test paths; production still applies alembic, and
        # the ``IF NOT EXISTS`` clauses make repeated calls a
        # no-op).
        self.ensure_journal_fts_index()
        logger.info("database_tables_created", backend=self.engine.dialect.name)

    def ensure_journal_fts_index(self) -> None:
        """Idempotently create the journal_entries_fts virtual table
        and its keep-in-sync triggers.

        Called automatically from :meth:`create_tables` so dev/test
        paths never need to run alembic. Production boots via alembic
        which creates the same artefacts; the ``IF NOT EXISTS``
        clauses here make a re-call from ``create_tables`` a no-op.

        On non-SQLite engines this is a clean no-op: only SQLite
        has the FTS5 feature, and Supabase ``tsvector`` is the
        future port layer (handled by a different code path
        layered on top of ``JournalService.search`` when the
        Supabase backend becomes primary).
        """

        if not self.database_url.startswith("sqlite"):
            return
        with self.engine.begin() as conn:
            for stmt in JOURNAL_FTS_INDEX_DDL:
                conn.execute(text(stmt))

    def drop_tables(self) -> None:
        import orovi.infrastructure.database.models  # noqa: F401

        Base.metadata.drop_all(bind=self.engine)
        logger.info("database_tables_dropped", backend=self.engine.dialect.name)

    @contextmanager
    def session(self) -> Generator[Session, None, None]:
        db = self.SessionLocal()
        try:
            yield db
        finally:
            db.close()
