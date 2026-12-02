"""SQLite-backed destructive cache admin (full rebuild only).

Implements :class:`BulkCacheAdmin` exclusively. The Sync Engine's
full cache rebuild path (Phase 2 Slice 3) is the only legitimate
caller; everyday application code never sees this surface.

See ADR-009 for the boundary rationale — separating ``truncate``
from the public ``CacheStore` Protocol keeps a destructive wipe
off the day-to-day cache surface.
"""

from __future__ import annotations

import asyncio
from collections.abc import Callable, Coroutine
from typing import Any, TypeVar

from orovi.infrastructure.database.engine import Database
from orovi.infrastructure.storage.models_registry import resolve_model

_T = TypeVar("_T")


class LocalCacheAdmin:
    """SQLite-backed implementation of the :class:`BulkCacheAdmin` Protocol.

    Holds only the destructive ``truncate`` operation; everything
    else lives on :class:`LocalCacheStore`. ``Container.cache_admin``
    is wired only when ``primary_storage == "supabase"``; in dev /
    test (``primary_storage == "local"``) it returns ``None`` so
    Sync Engine code branches before calling.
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

    async def truncate(self, table: str) -> None:
        await self._run_sync(_truncate_sync, self._database, table)


def _truncate_sync(database: Database, table: str) -> None:
    """Wipe the cache table wholesale — used in full cache rebuild."""
    model = resolve_model(table)
    with database.session() as session:
        session.query(model).delete()
        session.commit()
