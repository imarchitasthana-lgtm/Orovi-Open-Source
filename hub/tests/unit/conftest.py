"""Shared fixtures for the Phase 5 Journal unit tests.

Pytest discovers fixtures by name across modules; placing the
Journal-specific fixtures in ``tests/unit/conftest.py`` means every
journal test file can simply declare ``def test_x(journal_service,
profile_id)`` without import-time cross-fixture brittleness.
"""

from __future__ import annotations

import uuid
from collections.abc import Iterator
from pathlib import Path

import pytest

from orovi.application.journal.journal_service import JournalService
from orovi.infrastructure.database.engine import Database
from orovi.infrastructure.storage.local_table_store import LocalTableStore


@pytest.fixture
def journal_db(tmp_path: Path) -> Iterator[Database]:
    """Yield a fresh isolated SQLite-backed :class:`Database` with the
    Phase 5 idempotent FTS5 bootstrap already applied."""

    db_path = tmp_path / "journal.sqlite"
    database = Database(f"sqlite:///{db_path}")
    database.create_tables()
    yield database
    database.drop_tables()


@pytest.fixture
def journal_service(journal_db: Database) -> JournalService:
    """Yield a :class:`JournalService` wired against the fixture's
    ephemeral SQLite database. The primary store is the canonical
    ``LocalTableStore``; the database handle is only injected for the
    FTS5 search path."""

    return JournalService(
        primary_store=LocalTableStore(journal_db),
        database=journal_db,
    )


@pytest.fixture
def profile_id() -> uuid.UUID:
    """Stable UUID used by the test assertions."""

    return uuid.UUID("11111111-1111-1111-1111-111111111111")
