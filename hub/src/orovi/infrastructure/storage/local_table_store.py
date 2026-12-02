"""Local SQLite-backed primary store used in development and tests."""

from __future__ import annotations

import asyncio
import threading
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
from orovi.infrastructure.storage.table_store import TableStore

_T = TypeVar("_T")

# SQLite (and SQLAlchemy's SQLite dialect) does not provide a
# reliable row-level write lock that spans the read-modify-write
# cycle used by ``_update_sync``. A module-level lock serialises
# all primary-store updates. This is acceptable because SQLite
# already serialises writes; the lock only extends that guarantee
# to the application-level read before the write so that
# conditional updates (e.g. journal autosave ``revision_id``) are
# race-free for tests and single-process deployments.
_update_lock = threading.Lock()


class LocalTableStore(TableStore):
    """SQLite-backed table store. All mutations update the local database."""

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
        include_deleted: bool = False,
    ) -> Sequence[dict[str, Any]]:
        return await self._run_sync(_list_sync, self._database, table, filters, include_deleted)

    async def list_bounded(
        self, table: str, *, filters: Mapping[str, Any], limit: int = 100
    ) -> Sequence[dict[str, Any]]:
        return await self._run_sync(
            _list_sync, self._database, table, filters, False, max(1, min(limit, 100))
        )

    async def get(
        self, table: str, record_id: uuid.UUID, *, include_deleted: bool = False
    ) -> dict[str, Any] | None:
        return await self._run_sync(_get_sync, self._database, table, record_id, include_deleted)

    async def insert(self, table: str, record: dict[str, Any]) -> dict[str, Any]:
        return await self._run_sync(_insert_sync, self._database, table, record)

    async def update(
        self,
        table: str,
        record_id: uuid.UUID,
        record: dict[str, Any],
        *,
        where: Mapping[str, Any] | None = None,
    ) -> dict[str, Any] | None:
        return await self._run_sync(_update_sync, self._database, table, record_id, record, where)

    async def task_workflow(
        self, action: str, task_id: uuid.UUID, owner_id: uuid.UUID, payload: dict[str, Any]
    ) -> dict[str, Any] | None:
        from orovi.infrastructure.storage.task_workflows import run_task_workflow

        return await self._run_sync(
            run_task_workflow, self._database, action, task_id, owner_id, payload
        )

    async def purge(self, table: str, record_id: uuid.UUID) -> bool:
        def erase() -> bool:
            with self._database.session() as session:
                model = resolve_model(table)
                count = session.query(model).filter(model.__table__.c.id == record_id).delete()
                session.commit()
                return bool(count)

        return await self._run_sync(erase)

    async def delete(self, table: str, record_id: uuid.UUID) -> bool:
        return await self._run_sync(_delete_sync, self._database, table, record_id)


def _list_sync(
    database: Database,
    table: str,
    filters: Mapping[str, Any] | None,
    include_deleted: bool = False,
    limit: int | None = None,
) -> list[dict[str, Any]]:
    model = resolve_model(table)
    with database.session() as session:
        query: Query[Any] = session.query(model)
        if filters:
            for key, value in filters.items():
                query = query.filter(getattr(model, key) == value)
        if hasattr(model, "deleted_at") and not include_deleted:
            query = query.filter(model.deleted_at.is_(None))
        if limit is not None:
            if hasattr(model, "updated_at"):
                query = query.order_by(model.updated_at.desc(), cast(Any, model).id.desc())
            query = query.limit(limit)
        return [column_to_dict(row) for row in query.all()]


def _get_sync(
    database: Database, table: str, record_id: uuid.UUID, include_deleted: bool = False
) -> dict[str, Any] | None:
    model = resolve_model(table)
    with database.session() as session:
        row = session.get(model, record_id)
        if row is None or (
            not include_deleted and hasattr(row, "deleted_at") and row.deleted_at is not None
        ):
            return None
        return column_to_dict(row)


def _insert_sync(database: Database, table: str, record: dict[str, Any]) -> dict[str, Any]:
    model = resolve_model(table)
    with database.session() as session:
        obj = model(**coerce_record(model, record))
        session.add(obj)
        session.commit()
        session.refresh(obj)
        return column_to_dict(cast(Any, obj))


def _update_sync(
    database: Database,
    table: str,
    record_id: uuid.UUID,
    record: dict[str, Any],
    where: Mapping[str, Any] | None = None,
) -> dict[str, Any] | None:
    model = resolve_model(table)
    with _update_lock, database.session() as session:
        obj = session.get(model, record_id)
        if obj is None:
            return None
        if where is not None:
            for key, value in where.items():
                if getattr(obj, key) != value:
                    return None
        coerced = coerce_record(model, record)
        for key, value in coerced.items():
            setattr(obj, key, value)
        stamp_sync_metadata(obj, status="pending", bump_version=True, touch_updated_at=True)
        session.commit()
        session.refresh(obj)
        return column_to_dict(cast(Any, obj))


def _delete_sync(database: Database, table: str, record_id: uuid.UUID) -> bool:
    model = resolve_model(table)
    with database.session() as session:
        obj = session.get(model, record_id)
        if obj is None:
            return False
        cast(Any, obj).deleted_at = datetime.now(UTC)
        stamp_sync_metadata(obj, status="pending", bump_version=True, touch_updated_at=True)
        session.commit()
        return True
