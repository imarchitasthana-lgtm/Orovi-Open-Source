"""CalendarService — the caller's calendar events.

Events live in the ``calendar_events`` table, scoped to a household
and created by a profile. Listing filters by the caller's household
and optional start-time window; create stamps the caller as creator.
The web layer keeps its richer ``kind``/``source``/``participants``
vocabulary client-side; the hub stores the durable row.
"""

from __future__ import annotations

import uuid
from typing import Any

from orovi.application.dto.calendar_dto import CalendarEventCreateIn, CalendarEventUpdateIn
from orovi.infrastructure.storage.table_store import TableStore


class CalendarService:
    """Application service for the calendar_events store."""

    TABLE = "calendar_events"

    def __init__(self, primary_store: TableStore) -> None:
        self._primary = primary_store

    async def create(
        self,
        *,
        household_id: uuid.UUID,
        created_by_id: uuid.UUID,
        data: CalendarEventCreateIn,
    ) -> dict[str, Any]:
        """Insert one event into the caller's household."""

        record: dict[str, Any] = {
            "household_id": household_id,
            "created_by_id": created_by_id,
            "title": data.title,
            "description": data.description,
            "category": data.category,
            "location": data.location,
            "start_at": data.start_at,
            "end_at": data.end_at,
            "is_all_day": data.is_all_day,
            "reminder_minutes": data.reminder_minutes,
        }
        return await self._primary.insert(self.TABLE, record)

    async def list_for_household(
        self,
        household_id: uuid.UUID,
        *,
        profile_id: uuid.UUID,
        from_at: Any | None = None,
        to_at: Any | None = None,
        limit: int = 200,
    ) -> list[dict[str, Any]]:
        """Return the household's events, earliest first.

        ``from_at``/``to_at`` are ISO strings or datetimes compared
        against ``start_at``; ``None`` means unbounded on that side.
        """

        rows = list(
            await self._primary.list(
                self.TABLE, filters={"household_id": household_id, "created_by_id": profile_id}
            )
        )
        if from_at is not None:
            rows = [r for r in rows if str(r.get("start_at") or "") >= str(from_at)]
        if to_at is not None:
            rows = [r for r in rows if str(r.get("start_at") or "") <= str(to_at)]
        rows.sort(key=lambda r: str(r.get("start_at") or ""))
        return rows[:limit]

    async def get(
        self, event_id: uuid.UUID, household_id: uuid.UUID, profile_id: uuid.UUID
    ) -> dict[str, Any] | None:
        """Fetch one event, scoped to the household."""

        row = await self._primary.get(self.TABLE, event_id)
        if (
            row is None
            or str(row.get("household_id", "")) != str(household_id)
            or str(row.get("created_by_id", "")) != str(profile_id)
        ):
            return None
        return row

    #: Columns that may be explicitly cleared with ``null`` in a PATCH.
    #: Everything else is non-nullable; an explicit ``null`` for those
    #: is dropped rather than written (the database would reject it).
    NULLABLE_FIELDS = frozenset({"description", "location", "reminder_minutes"})

    async def update(
        self,
        event_id: uuid.UUID,
        household_id: uuid.UUID,
        data: CalendarEventUpdateIn,
        profile_id: uuid.UUID,
    ) -> dict[str, Any] | None:
        """Patch one event; scoped to the household.

        A field absent from the body is left untouched. A nullable
        field set to ``null`` in the body clears it — ``exclude_unset``
        keeps the distinction between "absent" and "explicit null",
        and this loop writes the nulls the client asked for.
        """

        row = await self.get(event_id, household_id, profile_id)
        if row is None:
            return None
        changes: dict[str, Any] = data.model_dump(exclude_unset=True)
        explicit_nulls = {k for k, v in changes.items() if v is None}
        changes = {k: v for k, v in changes.items() if v is not None}
        for k in explicit_nulls & self.NULLABLE_FIELDS:
            changes[k] = None
        if not changes:
            return row
        return await self._primary.update(self.TABLE, event_id, changes)

    async def delete(
        self, event_id: uuid.UUID, household_id: uuid.UUID, profile_id: uuid.UUID
    ) -> bool:
        """Delete one event; scoped to the household."""

        row = await self.get(event_id, household_id, profile_id)
        if row is None:
            return False
        await self._primary.delete(self.TABLE, event_id)
        return True
