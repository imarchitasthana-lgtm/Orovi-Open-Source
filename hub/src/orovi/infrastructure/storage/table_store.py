"""Primary storage abstraction for the hub."""

from __future__ import annotations

import uuid
from abc import ABC, abstractmethod
from collections.abc import Mapping, Sequence
from typing import Any


class TableStore(ABC):
    """Primary persistent store for a single table."""

    @abstractmethod
    async def list(
        self,
        table: str,
        *,
        filters: Mapping[str, Any] | None = None,
        include_deleted: bool = False,
    ) -> Sequence[dict[str, Any]]:
        """Return rows from the table matching the filters."""

    async def list_bounded(
        self, table: str, *, filters: Mapping[str, Any], limit: int = 100
    ) -> Sequence[dict[str, Any]]:
        """Read a bounded candidate window; production adapters apply the limit in storage."""
        return (await self.list(table, filters=filters))[:limit]

    @abstractmethod
    async def get(
        self, table: str, record_id: uuid.UUID, *, include_deleted: bool = False
    ) -> dict[str, Any] | None:
        """Return a single row by primary key, or ``None``."""

    @abstractmethod
    async def insert(self, table: str, record: dict[str, Any]) -> dict[str, Any]:
        """Insert a row and return the persisted row."""

    @abstractmethod
    async def update(
        self,
        table: str,
        record_id: uuid.UUID,
        record: dict[str, Any],
        *,
        where: Mapping[str, Any] | None = None,
    ) -> dict[str, Any] | None:
        """Update a row and return the persisted row.

        ``where`` is an optional column-equality precondition.
        When supplied, the underlying UPDATE is conditional:
        if any of the ``where`` columns have changed since the
        caller prepared the write, the update is silently
        aborted and ``None`` is returned. Callers re-fetch the
        row to disambiguate the miss (deleted vs stale state).
        Without ``where``, this is an unconditional update.
        """

    @abstractmethod
    async def delete(self, table: str, record_id: uuid.UUID) -> bool:
        """Soft delete a row. Returns ``True`` if the row existed."""

    async def purge(self, table: str, record_id: uuid.UUID) -> bool:
        """Permanently erase a row only for an explicit user-requested deletion."""
        raise NotImplementedError("This store does not support explicit permanent deletion")

    async def task_workflow(
        self, action: str, task_id: uuid.UUID, owner_id: uuid.UUID, payload: dict[str, Any]
    ) -> dict[str, Any] | None:
        """Run an owned task transition and its dependent writes atomically."""
        raise NotImplementedError("Atomic task workflows are unavailable in this store")
