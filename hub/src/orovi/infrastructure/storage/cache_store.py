"""Cache-role storage interface for the hub's local replica.

A ``CacheStore`` is the storage surface used **only** by the Sync
Engine (Phase 2, Slices 2-5) when it ingests remote changes into
the hub's local replica. Application services NEVER write to a
``CacheStore`` directly; they go through ``Container.primary_store``
(``TableStore``) on the authoritative primary.

ADR-009 draws the boundary:

* Application writes → ``TableStore`` (single-row CRUD semantics).
* Sync Engine writes  → ``CacheStore`` (bulk-only semantics).
* Both can be read by application services; cache reads are
  local-only fast paths and do NOT network-call the primary.

The boundary is enforced statically with ``typing.Protocol``: cache
implementations declare a narrowed surface (``list`` / ``get`` /
``bulk_upsert`` / ``bulk_delete``) without single-row ``insert`` /
``update`` / ``delete``. ``mypy strict`` rejects any application code
that would try to mutate the cache one row at a time.

Destructive administration (``truncate``) is split into a separate
``BulkCacheAdmin`` Protocol so the public ``CacheStore`` surface does
not expose a wipe operation. Container returns ``cache_admin`` only
when ``primary_storage == "supabase"``; in dev/test the property is
``None`` so Sync Engine code branches before calling.

Note on typing: ``Sequence`` (not ``list``) is used for the
collection parameter types inside this module because every
implementation declares a method named ``list`` and ``mypy
strict`` rejects ``list[dict[str, Any]]`` on a class that has a
member literally named ``list`` (the type annotation would resolve
to the method, not the builtin). ``Sequence`` is the contract
supertype that admits ``list`` impls without the naming collision.
"""

from __future__ import annotations

import uuid
from collections.abc import Mapping, Sequence
from typing import Any, Protocol


class CacheStore(Protocol):
    """Bulk-only storage surface for the Sync Engine.

    Implementations expose ONLY the methods declared below; they
    must NOT expose single-row ``insert`` / ``update`` / ``delete`` —
    those belong to ``TableStore`` and to the application layer.

    The application layer is statically permitted to READ from
    either surface (``list`` / ``get``), but it is forbidden to
    WRITE through this Protocol. Writes are owned by the Sync
    Engine (Phase 2 Slices 2-5) which dispatches ``bulk_upsert``
    and ``bulk_delete`` per ``sync_outbox`` row.
    """

    async def list(
        self,
        table: str,
        *,
        filters: Mapping[str, Any] | None = None,
    ) -> Sequence[dict[str, Any]]:
        """Return cache rows matching the filters (no network calls).

        Soft-deleted rows (rows with ``deleted_at`` set) are
        filtered out — callers see the same shape they would from
        ``TableStore.list``.
        """

    async def get(self, table: str, record_id: uuid.UUID) -> dict[str, Any] | None:
        """Return a single cache row, or ``None`` if absent / soft-deleted."""

    async def bulk_upsert(
        self,
        table: str,
        records: Sequence[dict[str, Any]],
    ) -> int:
        """Upsert a batch of cache rows.

        Records are matched by primary key; existing rows are
        updated, missing rows are inserted. The cache stamp for
        ``sync_status`` is forced to ``"synced"`` because the
        Sync Engine owns this write path and the cache is
        authoritative until a change lands upstream.
        Returns the number of records written.
        """

    async def bulk_delete(
        self,
        table: str,
        record_ids: Sequence[uuid.UUID],
    ) -> int:
        """Soft-delete a batch of cache rows.

        Stamps ``deleted_at``, flips ``sync_status`` to ``"synced"``
        and bumps ``sync_version`` per row (mirroring
        ``TableStore.delete`` semantics) so the cache row is
        excluded from subsequent ``list`` / ``get`` reads.
        Returns the number of records deleted.
        """


class BulkCacheAdmin(Protocol):
    """Destructive cache administration owned exclusively by Sync Engine internals.

    Only the cache rebuild path (Phase 2 Slice 3) calls
    ``truncate``. Holding it on a separate Protocol keeps the
    everyday ``CacheStore`` surface free of a wipe operation, so a
    misconfigured handler or future feature cannot accidentally
    wipe the local replica in production.
    """

    async def truncate(self, table: str) -> None:
        """Wipe every cache row in ``table`` (full rebuild only)."""


class NullCacheStore:
    """Structural no-op cache.

    Wired by ``Container.cache_store`` in dev/test mode
    (``primary_storage == "local"``) so call sites do not have to
    branch on ``None``. Each method returns the empty-collection
    shape the Sync Engine expects; ``NullCacheStore`` does NOT
    satisfy ``BulkCacheAdmin`` because ``Container.cache_admin`` is
    ``None`` in dev/test — Sync Engine code must branch before
    truncation.
    """

    async def list(
        self,
        table: str,
        *,
        filters: Mapping[str, Any] | None = None,
    ) -> Sequence[dict[str, Any]]:
        return []

    async def get(self, table: str, record_id: uuid.UUID) -> dict[str, Any] | None:
        return None

    async def bulk_upsert(
        self,
        table: str,
        records: Sequence[dict[str, Any]],
    ) -> int:
        return 0

    async def bulk_delete(
        self,
        table: str,
        record_ids: Sequence[uuid.UUID],
    ) -> int:
        return 0
