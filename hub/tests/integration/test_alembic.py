"""Integration tests for Alembic migrations."""

from __future__ import annotations

from pathlib import Path

import pytest
from alembic.config import Config
from sqlalchemy import create_engine, inspect

from alembic import command


@pytest.fixture
def fresh_sqlite(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> str:
    """Point Alembic at a throwaway SQLite database.

    Sets ``ALEMBIC_DATABASE_URL``, which is the highest-precedence target in
    ``alembic/env.py``. It deliberately does *not* rely on ``DATABASE_URL``:
    that variable is the local SQLite store, and when ``PRIMARY_STORAGE=supabase``
    the migration target is Postgres instead. Setting only ``DATABASE_URL``
    silently aimed these tests — including ``downgrade base`` — at whatever
    database ``PRIMARY_STORAGE`` pointed to.
    """

    db_path = tmp_path / "alembic_test.db"
    url = f"sqlite:///{db_path}"
    monkeypatch.setenv("ALEMBIC_DATABASE_URL", url)
    # Belt and brace: these tests downgrade to base, so make it impossible for
    # a future config change to aim them at a real database.
    assert url.startswith("sqlite:///"), f"refusing to run migrations against {url!r}"
    assert str(tmp_path) in url, "migration target must live under tmp_path"
    return url


def _alembic_config_for_url(url: str) -> Config:
    repo_root = Path(__file__).resolve().parent.parent.parent
    cfg = Config(str(repo_root / "alembic.ini"))
    cfg.set_main_option("sqlalchemy.url", url)
    # Pin ``script_location`` to the absolute path of the alembic/
    # versions directory so the test is cwd-independent. The default
    # ``script_location = alembic`` in alembic.ini is a relative
    # path that alembic resolves against the current working
    # directory at command time, so an invocation from the project
    # root fails with ``Path doesn't exist: alembic``.
    cfg.set_main_option("script_location", str(repo_root / "alembic"))
    return cfg


def test_alembic_upgrade_head_creates_expected_tables(
    fresh_sqlite: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    cfg = _alembic_config_for_url(fresh_sqlite)

    try:
        command.upgrade(cfg, "head")
        engine = create_engine(fresh_sqlite)
        try:
            inspector = inspect(engine)
            tables = set(inspector.get_table_names())
        finally:
            engine.dispose()
    finally:
        monkeypatch.delenv("ALEMBIC_DATABASE_URL", raising=False)

    expected = {
        "households",
        "profiles",
        "household_members",
        "devices",
        "tasks",
        "subtasks",
        "task_dependencies",
        "task_attachments",
        "calendar_events",
        "daily_plans",
        "schedule_blocks",
        "books",
        "reading_sessions",
        "book_notes",
        "reading_streaks",
        "focus_sessions",
        "focus_interruptions",
        "screen_time_policies",
        "screen_time_unlock_rules",
        "unlock_requests",
        "emergency_overrides",
        "activity_snapshots",
        "productivity_reports",
        "ai_conversations",
        "ai_messages",
        "ai_memory",
        "ai_settings",
        "goals",
        "notifications",
        "notification_preferences",
        "user_settings",
        "sync_outbox",
        "sync_cursors",
        "focus_blocklists",
        "support_tickets",
        "journal_entries",
        "journal_entries_fts",
        "journal_entries_fts_data",
        "journal_entries_fts_idx",
        "journal_entries_fts_content",
        "journal_entries_fts_docsize",
        "journal_entries_fts_config",
        "alembic_version",
        # These four used to be produced only by SQLAlchemy
        # ``create_tables()``, so a migrated-only database (i.e. Postgres)
        # never had them while SQLite did. They are now created by
        # ``reconcile_schema_with_models`` and asserted here.
        "health_entries",
        "goal_milestones",
        "agent_tasks",
        "agent_steps",
        "beta_waitlist",
        "referral_codes",
    }
    missing = expected - tables
    assert not missing, f"Alembic migration is missing tables: {missing}"


def test_alembic_downgrade_to_base_is_clean(
    fresh_sqlite: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    """``downgrade base`` removes every Orovi table.

    Alembic keeps the ``alembic_version`` bookkeeping table itself;
    that is implementation detail we don't pin in the assertion.
    """

    cfg = _alembic_config_for_url(fresh_sqlite)

    try:
        command.upgrade(cfg, "head")
        command.downgrade(cfg, "base")
        engine = create_engine(fresh_sqlite)
        try:
            inspector = inspect(engine)
            tables = set(inspector.get_table_names())
        finally:
            engine.dispose()
    finally:
        monkeypatch.delenv("ALEMBIC_DATABASE_URL", raising=False)

    orovi_tables = tables - {"alembic_version"}
    assert not orovi_tables, f"unexpected tables after downgrade: {orovi_tables}"
