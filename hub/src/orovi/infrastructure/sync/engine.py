"""Sync Engine — Offline-first synchronization with Supabase.

Implements ADR-009 strict store boundaries:
- Application writes go to primary_store (TableStore)
- Sync Engine writes to cache_store (CacheStore) via bulk operations only
- Destructive truncate via BulkCacheAdmin only
"""

from __future__ import annotations

import asyncio
import contextlib
import logging
import uuid
from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import UTC, datetime
from enum import StrEnum
from typing import Any, Literal, cast

import httpx
from sqlalchemy import text

from orovi.config import Settings
from orovi.infrastructure.database.engine import Database
from orovi.infrastructure.storage.cache_store import BulkCacheAdmin, CacheStore
from orovi.infrastructure.storage.table_store import TableStore

logger = logging.getLogger(__name__)

# -----------------------------------------------------------------────
# Types
# -----------------------------------------------------------------────

Operation = Literal["insert", "update", "delete"]
TableName = str
RecordId = uuid.UUID

SYNC_TABLES: tuple[TableName, ...] = (
    "households",
    "profiles",
    "devices",
    "tasks",
    "subtasks",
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
    "aisummary",
    "goals",
    "goal_milestones",
    "notifications",
    "notification_preferences",
    "journal_entries",
    "user_settings",
    "routines",
    "routine_completions",
    "habits",
    "habit_completions",
    "agent_tasks",
    "agent_steps",
    "focus_blocklists",
    "health_entries",
    "support_tickets",
)


class SyncStatus(StrEnum):
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"
    CONFLICT = "conflict"


@dataclass(frozen=True)
class SyncCursor:
    table_name: TableName
    last_synced_at: datetime
    last_sync_version: int


@dataclass(frozen=True)
class OutboxEntry:
    id: uuid.UUID
    table_name: TableName
    record_id: RecordId
    operation: Operation
    payload: dict[str, Any]
    created_at: datetime
    retry_count: int
    last_error: str | None
    processed_at: datetime | None


@dataclass(frozen=True)
class ConflictResolution:
    """Result of conflict resolution."""

    action: Literal["local_wins", "remote_wins", "merge", "manual"]
    merged_payload: dict[str, Any] | None = None


# -----------------------------------------------------------------────
# Conflict Resolver
# -----------------------------------------------------------------────


class ConflictResolver(ABC):
    """Strategy for resolving sync conflicts."""

    @abstractmethod
    async def resolve(
        self,
        table_name: TableName,
        local_record: dict[str, Any] | None,
        remote_record: dict[str, Any] | None,
        local_version: int,
        remote_version: int,
    ) -> ConflictResolution:
        pass


class LastWriteWinsResolver(ConflictResolver):
    """Default: last-write-wins based on updated_at."""

    async def resolve(
        self,
        table_name: TableName,
        local_record: dict[str, Any] | None,
        remote_record: dict[str, Any] | None,
        local_version: int,
        remote_version: int,
    ) -> ConflictResolution:
        if local_record is None:
            return ConflictResolution(action="remote_wins")
        if remote_record is None:
            return ConflictResolution(action="local_wins")

        local_updated = local_record.get("updated_at")
        remote_updated = remote_record.get("updated_at")

        if local_updated and remote_updated:
            if isinstance(local_updated, str):
                local_updated = datetime.fromisoformat(local_updated.replace("Z", "+00:00"))
            if isinstance(remote_updated, str):
                remote_updated = datetime.fromisoformat(remote_updated.replace("Z", "+00:00"))
            if local_updated >= remote_updated:
                return ConflictResolution(action="local_wins")
            return ConflictResolution(action="remote_wins")

        # Fallback to version comparison
        if local_version >= remote_version:
            return ConflictResolution(action="local_wins")
        return ConflictResolution(action="remote_wins")


# -----------------------------------------------------------------────
# Supabase Client
# -----------------------------------------------------------------────


class SupabaseSyncClient:
    """Thin wrapper around Supabase PostgREST for sync operations."""

    def __init__(self, settings: Settings, http_client: httpx.AsyncClient) -> None:
        self.settings = settings
        self.http_client = http_client
        self.base_url = (settings.supabase_url or "").rstrip("/")
        self.headers = {
            "apikey": settings.supabase_anon_key or "",
            "Authorization": f"Bearer {settings.supabase_service_role_key}",
            "Content-Type": "application/json",
            "Prefer": "return=minimal",
        }

    async def upsert(self, table: TableName, records: list[dict[str, Any]]) -> None:
        """Bulk upsert records to Supabase."""
        if not records:
            return
        url = f"{self.base_url}/rest/v1/{table}"
        # Use on_conflict for upsert
        params = {"on_conflict": "id"}
        response = await self.http_client.post(
            url,
            params=params,
            json=records,
            headers={**self.headers, "Prefer": "resolution=merge-duplicates,return=minimal"},
        )
        response.raise_for_status()

    async def delete(self, table: TableName, ids: list[RecordId]) -> None:
        """Bulk delete records from Supabase."""
        if not ids:
            return
        url = f"{self.base_url}/rest/v1/{table}"
        id_list = ",".join(f'"{id}"' for id in ids)
        params = {"id": f"in.({id_list})"}
        response = await self.http_client.delete(url, params=params, headers=self.headers)
        response.raise_for_status()

    async def fetch_since(
        self,
        table: TableName,
        since: datetime,
        limit: int = 1000,
    ) -> list[dict[str, Any]]:
        """Fetch records updated since timestamp."""
        url = f"{self.base_url}/rest/v1/{table}"
        params = {
            "updated_at": f"gte.{since.isoformat()}",
            "order": "updated_at.asc",
            "limit": str(limit),
            "select": "*",
        }
        response = await self.http_client.get(url, params=params, headers=self.headers)
        response.raise_for_status()
        return cast(list[dict[str, Any]], response.json())

    async def fetch_by_ids(self, table: TableName, ids: list[RecordId]) -> list[dict[str, Any]]:
        """Fetch specific records by ID."""
        if not ids:
            return []
        url = f"{self.base_url}/rest/v1/{table}"
        id_list = ",".join(f'"{id}"' for id in ids)
        params = {"id": f"in.({id_list})", "select": "*"}
        response = await self.http_client.get(url, params=params, headers=self.headers)
        response.raise_for_status()
        return cast(list[dict[str, Any]], response.json())


# -----------------------------------------------------------------────
# Sync Engine
# -----------------------------------------------------------------────


class SyncEngine:
    """
    Offline-first sync engine.

    Responsibilities:
    1. Process local outbox -> push to Supabase
    2. Pull remote changes -> apply to local cache
    3. Resolve conflicts
    4. Maintain sync cursors
    """

    def __init__(
        self,
        settings: Settings,
        primary_store: TableStore,
        cache_store: CacheStore,
        cache_admin: BulkCacheAdmin | None,
        http_client: httpx.AsyncClient,
        database: Database,
        conflict_resolver: ConflictResolver | None = None,
    ) -> None:
        self.settings = settings
        self.primary_store = primary_store
        self.cache_store = cache_store
        self.cache_admin = cache_admin
        self.http_client = http_client
        self.database = database
        self.conflict_resolver = conflict_resolver or LastWriteWinsResolver()
        self.supabase = SupabaseSyncClient(settings, http_client)

        self._running = False
        self._sync_task: asyncio.Task[None] | None = None
        self._interval = 30  # seconds

    # -----------------------------------------------------------------
    # Lifecycle
    # -----------------------------------------------------------------

    async def start(self) -> None:
        """Start the background sync loop."""
        if self._running:
            return
        self._running = True
        self._sync_task = asyncio.create_task(self._sync_loop())
        logger.info("Sync engine started")

    async def stop(self) -> None:
        """Stop the background sync loop."""
        self._running = False
        if self._sync_task:
            self._sync_task.cancel()
            with contextlib.suppress(asyncio.CancelledError):
                await self._sync_task
        logger.info("Sync engine stopped")

    async def _sync_loop(self) -> None:
        """Main sync loop."""
        while self._running:
            try:
                await self.sync_once()
            except Exception as e:
                logger.exception("Sync cycle failed: %s", e)
            await asyncio.sleep(self._interval)

    async def sync_once(self) -> None:
        """Run a single sync cycle."""
        if not self.settings.uses_supabase:
            logger.debug("Sync skipped: PRIMARY_STORAGE != supabase")
            return

        logger.info("Starting sync cycle")
        await self._push_outbox()
        await self._pull_changes()
        logger.info("Sync cycle completed")

    # Push: Outbox -> Supabase

    async def _push_outbox(self) -> None:
        """Process pending outbox entries."""
        # Get pending entries grouped by table
        with self.database.engine.connect() as conn:
            result = conn.execute(
                text("""
                SELECT id, table_name, record_id, operation, payload,
                       created_at, retry_count, last_error
                FROM sync_outbox
                WHERE processed_at IS NULL
                ORDER BY created_at
                LIMIT 500
            """)
            )
            rows = result.mappings().all()

        if not rows:
            return

        # Group by table for batch processing
        by_table: dict[TableName, list[dict[str, Any]]] = {}
        for row in rows:
            by_table.setdefault(row["table_name"], []).append(dict(row))

        for table, entries in by_table.items():
            await self._process_table_outbox(table, entries)

    async def _process_table_outbox(self, table: TableName, entries: list[dict[str, Any]]) -> None:
        """Process outbox entries for a single table."""
        inserts: list[dict[str, Any]] = []
        updates: list[dict[str, Any]] = []
        deletes: list[uuid.UUID] = []

        for entry in entries:
            op = entry["operation"]
            payload = entry["payload"]
            if op == "insert":
                inserts.append(payload)
            elif op == "update":
                updates.append(payload)
            elif op == "delete":
                deletes.append(uuid.UUID(str(entry["record_id"])))

        # Execute batch operations
        try:
            if inserts:
                await self.supabase.upsert(table, inserts)
            if updates:
                await self.supabase.upsert(table, updates)
            if deletes:
                await self.supabase.delete(table, deletes)

            # Mark as processed
            await self._mark_processed([e["id"] for e in entries])

        except Exception as e:
            logger.error("Failed to push outbox for %s: %s", table, e)
            await self._mark_failed([e["id"] for e in entries], str(e))

    async def _mark_processed(self, ids: list[uuid.UUID]) -> None:
        """Mark outbox entries as processed."""
        with self.database.engine.begin() as conn:
            id_list = ",".join(f"'{id}'" for id in ids)
            conn.execute(
                text(f"""
                UPDATE sync_outbox
                SET processed_at = datetime('now'), retry_count = retry_count
                WHERE id IN ({id_list})
            """)
            )

    async def _mark_failed(self, ids: list[uuid.UUID], error: str) -> None:
        """Mark outbox entries as failed."""
        with self.database.engine.begin() as conn:
            id_list = ",".join(f"'{id}'" for id in ids)
            conn.execute(
                text(f"""
                UPDATE sync_outbox
                SET retry_count = retry_count + 1,
                    last_error = :error
                WHERE id IN ({id_list})
            """),
                {"error": error},
            )

    # -----------------------------------------------------------------
    # Pull: Supabase -> Local Cache
    # -----------------------------------------------------------------

    async def _pull_changes(self) -> None:
        """Pull remote changes and apply to local cache."""
        cursors = await self._get_cursors()

        for table in SYNC_TABLES:
            cursor = cursors.get(table)
            since = cursor.last_synced_at if cursor else datetime(1970, 1, 1, tzinfo=UTC)

            try:
                await self._pull_table(table, since)
            except Exception as e:
                logger.error("Failed to pull %s: %s", table, e)

    async def _pull_table(self, table: TableName, since: datetime) -> None:
        """Pull changes for a single table since cursor."""
        batch_size = 1000
        offset = 0
        total_pulled = 0
        max_version = 0

        while True:
            remote_records = await self.supabase.fetch_since(table, since, batch_size)
            if not remote_records:
                break

            # Resolve conflicts and prepare bulk upsert
            to_upsert: list[dict[str, Any]] = []
            to_delete: list[uuid.UUID] = []

            for remote in remote_records:
                remote_id = uuid.UUID(str(remote["id"]))
                remote_version = remote.get("sync_version", 0)

                # Get local version
                local = await self.cache_store.get(table, remote_id)
                local_version = local.get("sync_version", 0) if local else 0

                if local and local.get("deleted_at") and not remote.get("deleted_at"):
                    # Local deleted, remote resurrected — remote wins
                    to_upsert.append(remote)
                elif local and not local.get("deleted_at") and remote.get("deleted_at"):
                    # Remote deleted — apply delete
                    to_delete.append(remote_id)
                elif local:
                    # Both exist — check for conflict
                    if remote_version > local_version:
                        resolution = await self.conflict_resolver.resolve(
                            table, local, remote, local_version, remote_version
                        )
                        if resolution.action == "remote_wins":
                            to_upsert.append(remote)
                        elif resolution.action == "local_wins":
                            # Keep local, but need to push to remote (handled by outbox)
                            pass
                        elif resolution.action == "merge" and resolution.merged_payload:
                            to_upsert.append(resolution.merged_payload)
                        else:  # manual
                            # Mark as conflict in local
                            conflict_record = {**local, "sync_status": "conflict"}
                            to_upsert.append(conflict_record)
                            from orovi.presentation.api.metrics import record_sync_conflict

                            record_sync_conflict()
                    elif remote_version > local_version:
                        to_upsert.append(remote)
                else:
                    # New record
                    to_upsert.append(remote)

                max_version = max(max_version, remote_version)

            # Bulk apply to cache
            if to_upsert:
                await self.cache_store.bulk_upsert(table, to_upsert)
            if to_delete:
                await self.cache_store.bulk_delete(table, to_delete)

            total_pulled += len(remote_records)
            offset += len(remote_records)

            if len(remote_records) < batch_size:
                break

        # Update cursor
        if total_pulled > 0:
            await self._update_cursor(table, since, max_version)

    # -----------------------------------------------------------------
    # Cursor Management
    # -----------------------------------------------------------------

    async def _get_cursors(self) -> dict[TableName, SyncCursor]:
        """Get all sync cursors."""
        with self.database.engine.connect() as conn:
            result = conn.execute(
                text("""
                SELECT table_name, last_synced_at, last_sync_version
                FROM sync_cursors
            """)
            )
            return {
                row.table_name: SyncCursor(
                    table_name=row.table_name,
                    last_synced_at=(
                        datetime.fromisoformat(row.last_synced_at.replace("Z", "+00:00"))
                        if isinstance(row.last_synced_at, str)
                        else row.last_synced_at
                    ),
                    last_sync_version=row.last_sync_version,
                )
                for row in result.mappings().all()
            }

    async def _update_cursor(self, table: TableName, last_synced: datetime, version: int) -> None:
        """Update sync cursor for a table."""
        with self.database.engine.begin() as conn:
            # SQLite-compatible upsert with id
            conn.execute(
                text("""
                INSERT INTO sync_cursors
                    (id, table_name, last_synced_at, last_sync_version, updated_at)
                VALUES (:id, :table, :synced, :version, datetime('now'))
                ON CONFLICT (table_name) DO UPDATE SET
                    last_synced_at = excluded.last_synced_at,
                    last_sync_version = excluded.last_sync_version,
                    updated_at = datetime('now')
            """),
                {
                    "id": str(uuid.uuid4()),
                    "table": table,
                    "synced": last_synced,
                    "version": version,
                },
            )

    # -----------------------------------------------------------------
    # Cache Rebuild (Full Sync)
    # -----------------------------------------------------------------

    async def full_rebuild(self) -> None:
        """Full cache rebuild from Supabase — destructive operation."""
        if not self.cache_admin:
            raise RuntimeError("Cache admin not available (PRIMARY_STORAGE != supabase)")

        logger.warning("Starting FULL CACHE REBUILD — this will truncate all local tables")

        for table in SYNC_TABLES:
            await self.cache_admin.truncate(table)
            await self._pull_table_full(table)

        # Reset all cursors
        with self.database.engine.begin() as conn:
            conn.execute(text("DELETE FROM sync_cursors"))

        logger.warning("Full cache rebuild completed")

    async def _pull_table_full(self, table: TableName) -> None:
        """Pull entire table from Supabase."""
        batch_size = 5000
        offset = 0

        while True:
            url = f"{(self.settings.supabase_url or '').rstrip('/')}/rest/v1/{table}"
            params = {
                "order": "updated_at.asc",
                "limit": str(batch_size),
                "offset": str(offset),
                "select": "*",
            }
            response = await self.http_client.get(url, params=params, headers=self.supabase.headers)
            response.raise_for_status()
            records = response.json()

            if not records:
                break

            await self.cache_store.bulk_upsert(table, records)
            offset += len(records)

            if len(records) < batch_size:
                break

            logger.info("Rebuild %s: pulled %d records", table, offset)


# -----------------------------------------------------------------────
# Factory
# -----------------------------------------------------------------────


def create_sync_engine(
    settings: Settings,
    primary_store: TableStore,
    cache_store: CacheStore,
    cache_admin: BulkCacheAdmin | None,
    http_client: httpx.AsyncClient,
    database: Database,
) -> SyncEngine:
    """Create and configure the sync engine."""
    return SyncEngine(
        settings=settings,
        primary_store=primary_store,
        cache_store=cache_store,
        cache_admin=cache_admin,
        http_client=http_client,
        database=database,
    )
