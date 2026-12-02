"""MemoryService — long-term facts the model can recall.

Implements the archive-not-delete semantics from the master
prompt via :class:`AIMemory.is_archived` (added in the Phase 3
alembic migration). Default retrieval filters
``is_archived=False AND deleted_at IS NULL`` so the two archive
tracks (``is_archived`` = user action; ``deleted_at`` = sync
engine structural soft-delete) never leak into context.

Ranking follows ADR-011 decision #4::

    score = importance * (1 / (days_since_last_accessed + 1))

The formula handles recency decay inline so there is no
background cron job to keep ``last_accessed_at`` consistent.
``last_accessed_at`` is bumped on every recall so a memory used
in a recent chat stays warm.
"""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Any

from orovi.application.services.preference_service import PreferenceService
from orovi.infrastructure.storage.table_store import TableStore


class MemoryService:
    """Long-term memory store backed by :class:`AIMemory`."""

    TABLE = "ai_memory"
    #: Upper bound on rows pulled before in-Python ranking. ``None``
    #: means unbounded; we keep this explicit because the ranking
    #: function is O(n log n) in Python without SQL aggregation.
    RANK_SUPERSET_LIMIT = 200

    def __init__(self, primary_store: TableStore) -> None:
        self._primary = primary_store

    async def list_active(
        self,
        profile_id: uuid.UUID,
        *,
        category: str | None = None,
        limit: int = 20,
    ) -> list[dict[str, Any]]:
        """Return non-archived memories for a profile, optionally
        filtered by category. ``TableStore.list`` already filters out
        :class:`SyncMixin`-soft-deleted rows (``deleted_at IS NULL``);
        we additionally require ``is_archived=False`` here.
        """

        filters: dict[str, Any] = {"profile_id": profile_id, "is_archived": False}
        if category is not None:
            filters["category"] = category
        rows = list(await self._primary.list(self.TABLE, filters=filters))
        rows.sort(
            key=lambda r: (
                _score_row(r, now=datetime.now(UTC)),
                r.get("updated_at") or r.get("created_at") or "",
            ),
            reverse=True,
        )
        return rows[:limit]

    async def rank_top_k(
        self,
        profile_id: uuid.UUID,
        *,
        k: int = 5,
    ) -> list[dict[str, Any]]:
        """Return the top-K active memories for a profile, ranked by
        ``importance * 1 / (days_since_last_accessed + 1)``.

        Bumps ``last_accessed_at`` on the returned rows so a memory
        used in a recent chat stays warm.
        """

        preferences = PreferenceService(self._primary)
        if not await preferences.memory_allowed(profile_id):
            return []
        privacy = await preferences.privacy(profile_id)
        rows = await self.list_active(profile_id, limit=self.RANK_SUPERSET_LIMIT)
        source_flags = {
            "journal": "remember_journal_entries",
            "conversation": "remember_conversations",
            "reading": "remember_reading_activity",
            "task": "remember_completed_tasks",
            "goal": "remember_goals",
        }
        rows = [
            row
            for row in rows
            if privacy.get(
                source_flags.get(
                    str((row.get("value") or {}).get("source", row.get("category"))),
                    "ai_memory_enabled",
                ),
                True,
            )
        ]
        scored = sorted(
            rows,
            key=lambda r: _score_row(r, now=datetime.now(UTC)),
            reverse=True,
        )
        top = scored[:k]
        now_iso = datetime.now(UTC)
        for row in top:
            try:
                await self._primary.update(
                    self.TABLE,
                    uuid.UUID(str(row["id"])),
                    {"last_accessed_at": now_iso},
                )
            except Exception:  # noqa: BLE001 — best effort
                # A flaky update should not fail the recall; the
                # next chat will re-warm the memory anyway.
                continue
        return top

    async def store(
        self,
        profile_id: uuid.UUID,
        *,
        category: str,
        key: str,
        value: dict[str, Any] | str | int | float | list[Any],
        importance: int = 5,
    ) -> dict[str, Any]:
        """Insert a new active memory row."""

        preferences = PreferenceService(self._primary)
        privacy = await preferences.privacy(profile_id)
        source = value.get("source", category) if isinstance(value, dict) else category
        source_flags = {
            "journal": "remember_journal_entries",
            "conversation": "remember_conversations",
            "reading": "remember_reading_activity",
            "task": "remember_completed_tasks",
            "goal": "remember_goals",
        }
        if not await preferences.memory_allowed(profile_id) or not privacy.get(
            source_flags.get(str(source), "ai_memory_enabled"), True
        ):
            raise ValueError("Memory storage is disabled by your privacy preferences")
        if importance < 1 or importance > 10:
            raise ValueError(f"importance must be between 1 and 10 (got {importance})")
        if not (1 <= len(category) <= 20):
            raise ValueError("category length must be 1..20 chars")
        record: dict[str, Any] = {
            "profile_id": profile_id,
            "category": category,
            "key": key,
            "value": value if isinstance(value, dict) else {"text": str(value)},
            "importance": importance,
            "is_archived": False,
        }
        return await self._primary.insert(self.TABLE, record)

    async def archive(self, memory_id: uuid.UUID, profile_id: uuid.UUID) -> dict[str, Any] | None:
        """Set ``is_archived = True``. Soft-archive per master prompt
        rule; the row remains queryable through :meth:`list_archived`.
        """

        return await self._primary.update(
            self.TABLE, memory_id, {"is_archived": True}, where={"profile_id": profile_id}
        )

    async def list_archived(
        self,
        profile_id: uuid.UUID,
        *,
        limit: int = 20,
    ) -> list[dict[str, Any]]:
        rows = list(
            await self._primary.list(
                self.TABLE,
                filters={"profile_id": profile_id, "is_archived": True},
            )
        )
        rows.sort(
            key=lambda r: r.get("updated_at") or r.get("created_at") or "",
            reverse=True,
        )
        return rows[:limit]

    async def get(self, memory_id: uuid.UUID) -> dict[str, Any] | None:
        return await self._primary.get(self.TABLE, memory_id)


def _score_row(row: dict[str, Any], *, now: datetime) -> float:
    """Compute the deterministic rank score ``importance * 1/(days+1)``.

    Days are computed from ``last_accessed_at`` when present, falling
    back to ``created_at`` for fresh rows so a brand-new memory
    starts at full recency.
    """

    importance = max(1, int(row.get("importance") or 1))
    reference = row.get("last_accessed_at") or row.get("created_at") or now.isoformat()
    try:
        reference_dt = _parse_iso(reference)
    except ValueError:
        reference_dt = now
    days = max(0.0, (now - reference_dt).total_seconds() / 86400.0)
    return importance * (1.0 / (days + 1.0))


def _parse_iso(value: str | datetime) -> datetime:
    """Parse an ISO8601 stamp; tolerate the trailing 'Z' the Sync
    Engine sometimes returns.

    Accepts a ``datetime`` directly because SQLAlchemy ``DateTime``
    columns return Python ``datetime`` objects on read; passing them
    through unchanged avoids an unnecessary string round-trip.

    The result is always tz-aware: when a parsed stamp lacks explicit
    tzinfo, UTC is assumed so callers can subtract from a tz-aware
    ``datetime.now(UTC)`` without a naive-vs-aware ``TypeError``.
    """

    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=UTC)
    cleaned = value.replace("Z", "+00:00")
    parsed = datetime.fromisoformat(cleaned)
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=UTC)
