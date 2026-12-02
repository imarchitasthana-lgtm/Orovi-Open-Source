"""SQLite-backed cache-only adapter for the Sync Engine.

Implements the :class:`CacheStore` Protocol exclusively for the
Sync Engine. Wraps ``Database`` directly because bulk operations
need SQLAlchemy bulk statements rather than the per-row session
semantics of ``LocalTableStore``.

Cache writes are NOT routed through ``sync_outbox`` here; the Sync
Engine owns outbox production (Phase 2, Slice 2 — Outbox
Processor). Today the cache surface is wired but unused; Slices
2-5 will exercise it without further Container changes.

The destructive ``truncate`` operation lives in
:mod:`orovi.infrastructure.storage.local_cache_admin`
(``LocalCacheAdmin``), behind the separate
:class:`BulkCacheAdmin` Protocol — see ADR-009.

See ADR-009 for the boundary contract and ADR-008 for the
acknowledged debt that this module pays down.

Type-annotation note: ``Sequence`` (not ``list``) is used on the
bulk method parameter types because every implementation declares
a method literally named ``list`` and ``mypy strict`` rejects
``list[dict[str, Any]]`` inside a class body that has a ``list``
member — the type would resolve to the method instead of the
builtin. ``Sequence`` is the weaker contract that admits ``list``
impls without the naming collision.
"""

from __future__ import annotations

import asyncio
import uuid
from collections.abc import Callable, Coroutine, Mapping, Sequence
from datetime import UTC, datetime
from typing import Any, TypeVar, cast

from sqlalchemy.orm import Query

from orovi.infrastructure.database.engine import Database
from orovi.infrastructure.storage.models_registry import (
    coerce_record,
    column_to_dict,
    resolve_model,
    stamp_sync_metadata,
)

_T = TypeVar("_T")


class LocalCacheStore:
    """SQLite-backed implementation of the :class:`CacheStore` Protocol.

    Implements ADR-009: only the methods declared on
    :class:`CacheStore` are defined here. Application code typed
    against ``CacheStore`` may call ``list`` / ``get`` (read) and
    Sync Engine code may call ``bulk_upsert`` / ``bulk_delete``
    (bulk write). ``mypy strict`` rejects any application code
    that tries to invoke a single-row ``insert`` / ``update`` /
    ``delete`` on this class.
    """

    def __init__(self, database: Database) -> None:
        self._database = database

    def _run_sync(
        self,
        fn: Callable[..., _T],
        *args: Any,
        **kwargs: Any,
    ) -> Coroutine[Any, Any, _T]:
        """Run a synchronous function in the default thread pool."""
        return asyncio.to_thread(fn, *args, **kwargs)

    async def list(
        self,
        table: str,
        *,
        filters: Mapping[str, Any] | None = None,
    ) -> Sequence[dict[str, Any]]:
        return await self._run_sync(_list_sync, self._database, table, filters)

    async def get(self, table: str, record_id: uuid.UUID) -> dict[str, Any] | None:
        return await self._run_sync(_get_sync, self._database, table, record_id)

    async def bulk_upsert(
        self,
        table: str,
        records: Sequence[dict[str, Any]],
    ) -> int:
        return await self._run_sync(_bulk_upsert_sync, self._database, table, records)

    async def bulk_delete(
        self,
        table: str,
        record_ids: Sequence[uuid.UUID],
    ) -> int:
        return await self._run_sync(_bulk_delete_sync, self._database, table, record_ids)


def _list_sync(
    database: Database,
    table: str,
    filters: Mapping[str, Any] | None,
) -> list[dict[str, Any]]:
    model = resolve_model(table)
    with database.session() as session:
        query: Query[Any] = session.query(model)
        if filters:
            for key, value in filters.items():
                query = query.filter(getattr(model, key) == value)
        if hasattr(model, "deleted_at"):
            query = query.filter(model.deleted_at.is_(None))
        return [column_to_dict(row) for row in query.all()]


def _get_sync(
    database: Database,
    table: str,
    record_id: uuid.UUID,
) -> dict[str, Any] | None:
    model = resolve_model(table)
    with database.session() as session:
        row = session.get(model, record_id)
        if row is None or (hasattr(row, "deleted_at") and row.deleted_at is not None):
            return None
        return column_to_dict(row)


def _bulk_upsert_sync(
    database: Database,
    table: str,
    records: Sequence[dict[str, Any]],
) -> int:
    """Upsert cache rows; force ``sync_status='synced'``.

    ADR-009: the cache reflects authoritative upstream state. Every
    row the Sync Engine writes here mirrors what Supabase has right
    now, so the local cache is consistent until the next delta pull.
    """
    if not records:
        return 0
    model = resolve_model(table)
    now = datetime.now(UTC)
    with database.session() as session:
        for record in records:
            coerced = coerce_record(model, record)
            record_id = coerced.get("id")
            existing = session.get(model, record_id) if record_id is not None else None
            # Preserve upstream sync_version if present in the record.
            # The Sync Engine sends the authoritative version from Supabase.
            upstream_version = coerced.get("sync_version")
            if existing is not None:
                for key, value in coerced.items():
                    setattr(existing, key, value)
                stamp_sync_metadata(
                    existing,
                    status="synced",
                    bump_version=True,
                    touch_updated_at=True,
                )
            else:
                obj = model(**coerced)
                if hasattr(obj, "created_at") and not getattr(obj, "created_at", None):
                    obj.created_at = now
                # If upstream provided a sync_version, use it; otherwise default to 1
                if upstream_version is not None and hasattr(obj, "sync_version"):
                    obj.sync_version = upstream_version
                stamp_sync_metadata(
                    obj,
                    status="synced",
                    bump_version=False,
                    touch_updated_at=False,
                )
                session.add(obj)
        session.commit()
    return len(records)


def _bulk_delete_sync(
    database: Database,
    table: str,
    record_ids: Sequence[uuid.UUID],
) -> int:
    """Soft-delete cache rows; force ``sync_status='synced'``.

    ADR-009: the cache reflects authoritative upstream state. Bulk-
    delete runs after the Sync Engine receives a remote-delta
    payload saying the row was removed upstream; the row's
    ``deleted_at`` plus bumped ``sync_version`` plus
    ``sync_status='synced'`` make the deletion authoritative
    locally. A subsequent Sync Engine cycle sees the row absent
    from the upstream payload and skips the redundant upsert.
    """
    if not record_ids:
        return 0
    model = resolve_model(table)
    now = datetime.now(UTC)
    count = 0
    with database.session() as session:
        for record_id in record_ids:
            obj = session.get(model, record_id)
            if obj is None:
                continue
            cast(Any, obj).deleted_at = now
            stamp_sync_metadata(
                obj,
                status="synced",
                bump_version=True,
                touch_updated_at=False,
            )
            count += 1
        session.commit()
    return count
