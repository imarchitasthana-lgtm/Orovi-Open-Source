"""Free time calculator for daily planner integration.

Calculates available time slots given calendar events, schedule blocks,
and user-defined planning hours. Used by the daily planner to show
free time and detect conflicts.
"""

from __future__ import annotations

import uuid
from datetime import UTC, date, datetime, time, timedelta
from typing import Any
from zoneinfo import ZoneInfo

from orovi.infrastructure.storage.table_store import TableStore


def instant(value: Any) -> datetime:
    parsed = (
        value
        if isinstance(value, datetime)
        else datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    )
    return parsed.replace(tzinfo=UTC) if parsed.tzinfo is None else parsed.astimezone(UTC)


def local_instant(day: date, clock: str, timezone: str) -> datetime:
    zone = ZoneInfo(timezone)
    wall = datetime.combine(day, time.fromisoformat(clock))
    aware = wall.replace(tzinfo=zone)
    if aware.astimezone(UTC).astimezone(zone).replace(tzinfo=None) != wall:
        raise ValueError("Planning hours fall in a nonexistent local time")
    if aware.utcoffset() != wall.replace(tzinfo=zone, fold=1).utcoffset():
        raise ValueError("Planning hours fall in an ambiguous local time")
    return aware.astimezone(UTC)


class FreeTimeService:
    """Calculates free time slots for a given day."""

    def __init__(self, store: TableStore) -> None:
        self.store = store

    async def get_busy_blocks(
        self,
        profile_id: uuid.UUID,
        household_id: uuid.UUID | None,
        day: date,
        timezone: str,
        planning_start: str,
        planning_end: str,
    ) -> list[tuple[datetime, datetime, dict[str, Any]]]:
        """Get all busy blocks (calendar events + schedule blocks) for a day."""
        start_utc = local_instant(day, planning_start, timezone)
        end_utc = local_instant(day, planning_end, timezone)

        busy: list[tuple[datetime, datetime, dict[str, Any]]] = []

        # Calendar events (external + local)
        events = []
        if household_id:
            events = list(
                await self.store.list(
                    "calendar_events",
                    filters={"household_id": household_id, "created_by_id": profile_id},
                )
            )
        for event in events:
            event_start = instant(event["start_at"])
            event_end = instant(event["end_at"])
            if event_end <= start_utc or event_start >= end_utc:
                continue
            busy.append(
                (
                    max(event_start, start_utc),
                    min(event_end, end_utc),
                    {
                        "type": "calendar_event",
                        "id": str(event["id"]),
                        "title": event["title"],
                        "source": (event.get("recurrence_rule") or {}).get(
                            "external_provider", "local"
                        ),
                        "is_all_day": event.get("is_all_day", False),
                    },
                )
            )

        # Schedule blocks from daily plans
        plans = await self.store.list("daily_plans", filters={"profile_id": profile_id})
        for plan in plans:
            if plan["plan_date"] != day:
                continue
            blocks = await self.store.list("schedule_blocks", filters={"daily_plan_id": plan["id"]})
            for block in blocks:
                block_start = instant(block["start_at"])
                block_end = instant(block["end_at"])
                if block_end <= start_utc or block_start >= end_utc:
                    continue
                busy.append(
                    (
                        max(block_start, start_utc),
                        min(block_end, end_utc),
                        {
                            "type": "schedule_block",
                            "id": str(block["id"]),
                            "title": block["title"],
                            "block_type": block["block_type"],
                            "task_id": str(block["task_id"]) if block.get("task_id") else None,
                            "is_flexible": block.get("is_flexible", True),
                        },
                    )
                )

        # Focus sessions (active/completed today)
        focus_sessions = list(
            await self.store.list(
                "focus_sessions",
                filters={"profile_id": profile_id},
            )
        )
        for session in focus_sessions:
            if session.get("status") not in ("active", "completed"):
                continue
            session_start = instant(session["started_at"])
            session_end = instant(session["ended_at"]) if session.get("ended_at") else utc_now()
            session_date = session_start.astimezone(ZoneInfo(timezone)).date()
            if session_date != day:
                continue
            if session_end <= start_utc or session_start >= end_utc:
                continue
            busy.append(
                (
                    max(session_start, start_utc),
                    min(session_end, end_utc),
                    {
                        "type": "focus_session",
                        "id": str(session["id"]),
                        "title": "Focus Session",
                        "task_id": str(session["task_id"]) if session.get("task_id") else None,
                    },
                )
            )

        # Sort by start time
        busy.sort(key=lambda x: x[0])
        return busy

    def merge_overlapping_blocks(
        self, busy: list[tuple[datetime, datetime, dict[str, Any]]]
    ) -> list[tuple[datetime, datetime, list[dict[str, Any]]]]:
        """Merge overlapping busy blocks, keeping track of all contributing blocks."""
        if not busy:
            return []

        merged: list[tuple[datetime, datetime, list[dict[str, Any]]]] = []
        current_start, current_end, current_meta = busy[0]
        current_metas = [current_meta]

        for start, end, meta in busy[1:]:
            if start <= current_end:  # Overlaps
                current_end = max(current_end, end)
                current_metas.append(meta)
            else:
                merged.append((current_start, current_end, current_metas))
                current_start, current_end, current_metas = start, end, [meta]

        merged.append((current_start, current_end, current_metas))
        return merged

    def calculate_free_slots(
        self,
        busy: list[tuple[datetime, datetime, list[dict[str, Any]]]],
        day_start: datetime,
        day_end: datetime,
        min_slot_minutes: int = 15,
    ) -> list[dict[str, Any]]:
        """Calculate free time slots between busy blocks."""
        free_slots: list[dict[str, Any]] = []
        current = day_start

        for busy_start, busy_end, _metas in busy:
            if busy_start > current:
                duration = busy_start - current
                if duration >= timedelta(minutes=min_slot_minutes):
                    free_slots.append(
                        {
                            "start_at": current.isoformat(),
                            "end_at": busy_start.isoformat(),
                            "duration_minutes": int(duration.total_seconds() / 60),
                        }
                    )
            current = max(current, busy_end)

        if current < day_end:
            duration = day_end - current
            if duration >= timedelta(minutes=min_slot_minutes):
                free_slots.append(
                    {
                        "start_at": current.isoformat(),
                        "end_at": day_end.isoformat(),
                        "duration_minutes": int(duration.total_seconds() / 60),
                    }
                )

        return free_slots

    async def get_free_time(
        self,
        profile_id: uuid.UUID,
        household_id: uuid.UUID | None,
        day: date,
        timezone: str,
        planning_start: str = "07:00",
        planning_end: str = "22:00",
        min_slot_minutes: int = 15,
    ) -> dict[str, Any]:
        """Get free time slots for a day."""
        day_start = local_instant(day, planning_start, timezone)
        day_end = local_instant(day, planning_end, timezone)

        busy_raw = await self.get_busy_blocks(
            profile_id, household_id, day, timezone, planning_start, planning_end
        )
        busy_merged = self.merge_overlapping_blocks(busy_raw)
        free_slots = self.calculate_free_slots(busy_merged, day_start, day_end, min_slot_minutes)

        return {
            "date": day.isoformat(),
            "timezone": timezone,
            "planning_start": planning_start,
            "planning_end": planning_end,
            "busy_blocks": [
                {
                    "start_at": start.isoformat(),
                    "end_at": end.isoformat(),
                    "sources": metas,
                }
                for start, end, metas in busy_merged
            ],
            "free_slots": free_slots,
        }

    async def detect_conflicts(
        self,
        profile_id: uuid.UUID,
        household_id: uuid.UUID | None,
        day: date,
        timezone: str,
        planning_start: str = "07:00",
        planning_end: str = "22:00",
    ) -> list[dict[str, Any]]:
        """Detect calendar conflicts (overlapping events, task/event overlaps)."""
        busy_raw = await self.get_busy_blocks(
            profile_id, household_id, day, timezone, planning_start, planning_end
        )

        conflicts: list[dict[str, Any]] = []

        # Check for overlapping calendar events
        calendar_events = [b for b in busy_raw if b[2]["type"] == "calendar_event"]
        for i, (start1, end1, meta1) in enumerate(calendar_events):
            for start2, end2, meta2 in calendar_events[i + 1 :]:
                if start1 < end2 and start2 < end1:  # Overlap
                    conflicts.append(
                        {
                            "conflict_type": "event_event",
                            "event_id": uuid.UUID(meta1["id"]),
                            "event_title": meta1["title"],
                            "event_start": start1.isoformat(),
                            "event_end": end1.isoformat(),
                            "conflicting_event_id": uuid.UUID(meta2["id"]),
                            "conflicting_event_title": meta2["title"],
                            "conflicting_event_start": start2.isoformat(),
                            "conflicting_event_end": end2.isoformat(),
                        }
                    )

        # Check for task/event overlaps (schedule blocks vs calendar events)
        schedule_blocks = [b for b in busy_raw if b[2]["type"] == "schedule_block"]
        for block_start, block_end, block_meta in schedule_blocks:
            for event_start, event_end, event_meta in calendar_events:
                if block_start < event_end and event_start < block_end:  # Overlap
                    conflicts.append(
                        {
                            "conflict_type": "event_task",
                            "event_id": uuid.UUID(event_meta["id"]),
                            "event_title": event_meta["title"],
                            "event_start": event_start.isoformat(),
                            "event_end": event_end.isoformat(),
                            "conflicting_block_id": uuid.UUID(block_meta["id"]),
                            "conflicting_block_title": block_meta["title"],
                            "conflicting_block_start": block_start.isoformat(),
                            "conflicting_block_end": block_end.isoformat(),
                        }
                    )

        # Check for task/task overlaps (schedule blocks)
        for i, (start1, end1, meta1) in enumerate(schedule_blocks):
            for start2, end2, meta2 in schedule_blocks[i + 1 :]:
                if start1 < end2 and start2 < end1:  # Overlap
                    conflicts.append(
                        {
                            "conflict_type": "task_task",
                            "event_id": uuid.UUID(meta1["id"]),
                            "event_title": meta1["title"],
                            "event_start": start1.isoformat(),
                            "event_end": end1.isoformat(),
                            "conflicting_block_id": uuid.UUID(meta2["id"]),
                            "conflicting_block_title": meta2["title"],
                            "conflicting_block_start": start2.isoformat(),
                            "conflicting_block_end": end2.isoformat(),
                        }
                    )

        return conflicts


def utc_now() -> datetime:
    return datetime.now(UTC)
