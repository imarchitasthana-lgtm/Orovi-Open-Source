"""Unit tests for Sync Engine."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from unittest.mock import AsyncMock

import pytest
from sqlalchemy import text

from orovi.config import Settings
from orovi.infrastructure.database.engine import Database
from orovi.infrastructure.storage.local_cache_admin import LocalCacheAdmin
from orovi.infrastructure.storage.local_cache_store import LocalCacheStore
from orovi.infrastructure.storage.local_table_store import LocalTableStore
from orovi.infrastructure.sync.engine import (
    SYNC_TABLES,
    LastWriteWinsResolver,
    SyncEngine,
    create_sync_engine,
)


@pytest.fixture
def settings(tmp_path):
    db_path = tmp_path / "test.db"
    return Settings(
        DATABASE_URL=f"sqlite:///{db_path}",
        SUPABASE_JWT_SECRET="test-secret-32-chars-long-enough",
        HUB_JWT_SECRET="test-hub-secret-32-chars-long-enough",
        PRIMARY_STORAGE="supabase",
        SUPABASE_URL="http://localhost:54321",
        SUPABASE_SERVICE_ROLE_KEY="test-service-role",
        SUPABASE_ANON_KEY="test-anon",
        OROVI_ENV="development",
        AI_DISABLED=True,
    )


@pytest.fixture
def database(settings):
    db = Database(settings.database_url)
    db.create_tables()
    return db


@pytest.fixture
def primary_store(database):
    return LocalTableStore(database)


@pytest.fixture
def cache_store(database):
    return LocalCacheStore(database)


@pytest.fixture
def cache_admin(database):
    return LocalCacheAdmin(database)


@pytest.fixture
def http_client():
    return AsyncMock()


@pytest.fixture
def sync_engine(settings, primary_store, cache_store, cache_admin, http_client, database):
    return SyncEngine(
        settings=settings,
        primary_store=primary_store,
        cache_store=cache_store,
        cache_admin=cache_admin,
        http_client=http_client,
        database=database,
    )


# Helper function
def _normalize_dt(dt: datetime | str) -> str:
    """Normalize datetime to ISO format for comparison."""
    if isinstance(dt, datetime):
        return dt.isoformat()
    # SQLite returns 'YYYY-MM-DD HH:MM:SS+00:00' - convert to ISO
    return dt.replace(" ", "T")


class TestLastWriteWinsResolver:
    @pytest.mark.asyncio
    async def test_local_wins_when_newer(self):
        resolver = LastWriteWinsResolver()
        local = {"updated_at": datetime(2024, 1, 2, tzinfo=UTC), "sync_version": 2}
        remote = {"updated_at": datetime(2024, 1, 1, tzinfo=UTC), "sync_version": 1}

        result = await resolver.resolve("tasks", local, remote, 2, 1)
        assert result.action == "local_wins"

    @pytest.mark.asyncio
    async def test_remote_wins_when_newer(self):
        resolver = LastWriteWinsResolver()
        local = {"updated_at": datetime(2024, 1, 1, tzinfo=UTC), "sync_version": 1}
        remote = {"updated_at": datetime(2024, 1, 2, tzinfo=UTC), "sync_version": 2}

        result = await resolver.resolve("tasks", local, remote, 1, 2)
        assert result.action == "remote_wins"

    @pytest.mark.asyncio
    async def test_remote_wins_when_local_none(self):
        resolver = LastWriteWinsResolver()
        remote = {"updated_at": datetime(2024, 1, 1, tzinfo=UTC), "sync_version": 1}

        result = await resolver.resolve("tasks", None, remote, 0, 1)
        assert result.action == "remote_wins"

    @pytest.mark.asyncio
    async def test_local_wins_when_remote_none(self):
        resolver = LastWriteWinsResolver()
        local = {"updated_at": datetime(2024, 1, 1, tzinfo=UTC), "sync_version": 1}

        result = await resolver.resolve("tasks", local, None, 1, 0)
        assert result.action == "local_wins"

    @pytest.mark.asyncio
    async def test_fallback_to_version_when_no_timestamps(self):
        resolver = LastWriteWinsResolver()
        local = {"sync_version": 2}
        remote = {"sync_version": 1}

        result = await resolver.resolve("tasks", local, remote, 2, 1)
        assert result.action == "local_wins"


class TestSyncEngine:
    def test_sync_tables_only_include_versioned_models(self):
        assert "task_dependencies" not in SYNC_TABLES
        assert "beta_waitlist" not in SYNC_TABLES
        assert "referral_codes" not in SYNC_TABLES

    @pytest.mark.asyncio
    async def test_create_sync_engine(
        self, settings, primary_store, cache_store, cache_admin, http_client, database
    ):
        engine = create_sync_engine(
            settings=settings,
            primary_store=primary_store,
            cache_store=cache_store,
            cache_admin=cache_admin,
            http_client=http_client,
            database=database,
        )
        assert isinstance(engine, SyncEngine)
        assert engine.settings == settings
        assert engine.conflict_resolver is not None

    @pytest.mark.asyncio
    async def test_sync_engine_start_stop(self, sync_engine):
        await sync_engine.start()
        assert sync_engine._running is True
        assert sync_engine._sync_task is not None

        await sync_engine.stop()
        assert sync_engine._running is False

    @pytest.mark.asyncio
    async def test_sync_skipped_when_not_supabase(
        self, settings, primary_store, cache_store, cache_admin, http_client, database
    ):
        settings.primary_storage = "local"
        engine = create_sync_engine(
            settings=settings,
            primary_store=primary_store,
            cache_store=cache_store,
            cache_admin=cache_admin,
            http_client=http_client,
            database=database,
        )

        # Should not raise, just return early
        await engine.sync_once()

    @pytest.mark.asyncio
    async def test_get_cursors_empty(self, sync_engine):
        cursors = await sync_engine._get_cursors()
        assert cursors == {}

    @pytest.mark.asyncio
    async def test_update_and_get_cursor(self, sync_engine, database):
        table = "tasks"
        since = datetime(2024, 1, 1, tzinfo=UTC)
        version = 5

        await sync_engine._update_cursor(table, since, version)
        cursors = await sync_engine._get_cursors()

        assert table in cursors
        assert _normalize_dt(cursors[table].last_synced_at) == since.isoformat()
        assert cursors[table].last_sync_version == version

    @pytest.mark.asyncio
    async def test_update_cursor_upsert(self, sync_engine, database):
        """Test that cursor upsert works (insert then update)."""
        table = "tasks"
        since1 = datetime(2024, 1, 1, tzinfo=UTC)
        since2 = datetime(2024, 1, 2, tzinfo=UTC)

        await sync_engine._update_cursor(table, since1, 1)
        await sync_engine._update_cursor(table, since2, 2)

        cursors = await sync_engine._get_cursors()
        assert table in cursors
        assert _normalize_dt(cursors[table].last_synced_at) == since2.isoformat()
        assert cursors[table].last_sync_version == 2

    @pytest.mark.asyncio
    async def test_get_cursors_parses_sqlite_timestamp_strings(self, sync_engine, database):
        await sync_engine._update_cursor("goals", datetime(2024, 1, 1, tzinfo=UTC), 1)

        cursors = await sync_engine._get_cursors()

        assert isinstance(cursors["goals"].last_synced_at, datetime)
        assert cursors["goals"].last_synced_at.isoformat() == "2024-01-01T00:00:00+00:00"


class TestSupabaseSyncClient:
    @pytest.mark.asyncio
    async def test_upsert_empty_list(self, settings, http_client):
        from orovi.infrastructure.sync.engine import SupabaseSyncClient

        client = SupabaseSyncClient(settings, http_client)
        await client.upsert("tasks", [])
        http_client.post.assert_not_called()

    @pytest.mark.asyncio
    async def test_delete_empty_list(self, settings, http_client):
        from orovi.infrastructure.sync.engine import SupabaseSyncClient

        client = SupabaseSyncClient(settings, http_client)
        await client.delete("tasks", [])
        http_client.delete.assert_not_called()


class TestSyncEngineOutbox:
    @pytest.mark.asyncio
    async def test_mark_processed(self, sync_engine, database):
        # Insert a fake outbox entry
        entry_id = uuid.uuid4()
        record_id = uuid.uuid4()
        with database.engine.begin() as conn:
            conn.execute(
                text("""INSERT INTO sync_outbox
                   (id, table_name, record_id, operation, payload, created_at, retry_count)
                   VALUES (:id, :table, :record, :op, :payload, :created, 0)"""),
                {
                    "id": str(entry_id),
                    "table": "tasks",
                    "record": str(record_id),
                    "op": "insert",
                    "payload": '{"title": "test"}',
                    "created": datetime.now(UTC).isoformat(),
                },
            )

        await sync_engine._mark_processed([entry_id])

        with database.engine.connect() as conn:
            result = conn.execute(
                text("SELECT processed_at FROM sync_outbox WHERE id = :id"), {"id": str(entry_id)}
            ).fetchone()
            assert result[0] is not None

    @pytest.mark.asyncio
    async def test_mark_failed(self, sync_engine, database):
        entry_id = uuid.uuid4()
        record_id = uuid.uuid4()
        with database.engine.begin() as conn:
            conn.execute(
                text("""INSERT INTO sync_outbox
                   (id, table_name, record_id, operation, payload, created_at, retry_count)
                   VALUES (:id, :table, :record, :op, :payload, :created, 0)"""),
                {
                    "id": str(entry_id),
                    "table": "tasks",
                    "record": str(record_id),
                    "op": "insert",
                    "payload": '{"title": "test"}',
                    "created": datetime.now(UTC).isoformat(),
                },
            )

        await sync_engine._mark_failed([entry_id], "Connection timeout")

        with database.engine.connect() as conn:
            result = conn.execute(
                text("SELECT retry_count, last_error FROM sync_outbox WHERE id = :id"),
                {"id": str(entry_id)},
            ).fetchone()
            assert result[0] == 1
            assert result[1] == "Connection timeout"


# Import LocalCacheStore for the fixture
