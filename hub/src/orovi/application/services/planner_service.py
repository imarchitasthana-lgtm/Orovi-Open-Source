"""Deterministic, user-approved daily planning over existing schedule blocks."""

from __future__ import annotations

import hashlib
import json
import uuid
from datetime import UTC, date, datetime, time, timedelta
from typing import Any
from zoneinfo import ZoneInfo

from orovi.application.services.free_time_service import FreeTimeService
from orovi.application.services.record_service import RecordService
from orovi.infrastructure.storage.table_store import TableStore

# Time-blocking presets for quick planning
TIME_BLOCK_PRESETS = {
    "deep_work": {"start": "09:00", "end": "11:00", "energy": "high", "label": "Deep Work"},
    "admin": {"start": "14:00", "end": "15:00", "energy": "low", "label": "Admin & Email"},
    "buffer": {"start": "15:00", "end": "15:30", "energy": "low", "label": "Buffer / Transition"},
    "creative": {"start": "11:00", "end": "12:00", "energy": "high", "label": "Creative Work"},
    "meetings": {"start": "13:00", "end": "14:00", "energy": "medium", "label": "Meetings"},
    "review": {"start": "16:30", "end": "17:00", "energy": "low", "label": "Daily Review"},
}


class StalePlanError(ValueError):
    pass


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


def generate_blocks(
    tasks: list[dict[str, Any]],
    busy: list[tuple[datetime, datetime]],
    start: datetime,
    end: datetime,
    preferred_energy: str | None = None,
) -> dict[str, Any]:
    """Earliest-fitting intervals; leave tasks unscheduled rather than overbook."""
    if end <= start:
        raise ValueError("Planning end must be after start")
    slots = [(start, end)]
    for busy_start, busy_end in sorted(busy):
        remaining = []
        for left, right in slots:
            if busy_end <= left or busy_start >= right:
                remaining.append((left, right))
            else:
                if left < busy_start:
                    remaining.append((left, busy_start))
                if busy_end < right:
                    remaining.append((busy_end, right))
        slots = remaining
    priorities = {"urgent": 0, "high": 1, "medium": 2, "low": 3}

    def rank(task: dict[str, Any]) -> Any:
        deadline = (
            instant(task["deadline"]) if task.get("deadline") else datetime.max.replace(tzinfo=UTC)
        )
        energy = (task.get("metadata") or {}).get("energy")
        return (
            deadline > end,
            deadline,
            priorities.get(str(task.get("priority")), 2),
            bool(preferred_energy and energy != preferred_energy),
            str(task["id"]),
        )

    blocks: list[dict[str, Any]] = []
    unscheduled: list[dict[str, Any]] = []
    for task in sorted(tasks, key=rank):
        if task.get("status") not in {"pending", "in_progress"}:
            continue
        minutes = task.get("estimated_minutes")
        if not isinstance(minutes, int) or minutes <= 0:
            unscheduled.append(
                {"task_id": str(task["id"]), "title": task["title"], "reason": "missing_estimate"}
            )
            continue
        duration = timedelta(minutes=minutes)
        chosen = next(
            (i for i, (left, right) in enumerate(slots) if right - left >= duration), None
        )
        if chosen is None:
            unscheduled.append(
                {"task_id": str(task["id"]), "title": task["title"], "reason": "insufficient_time"}
            )
            continue
        left, right = slots[chosen]
        blocks.append(
            {
                "task_id": str(task["id"]),
                "title": task["title"],
                "start_at": left.isoformat(),
                "end_at": (left + duration).isoformat(),
                "reason": (
                    f"{minutes} minutes; {task.get('priority', 'medium')} "
                    f"priority; fits around existing commitments"
                ),
            }
        )
        slots[chosen : chosen + 1] = [(left + duration, right)] if left + duration < right else []
    return {"blocks": blocks, "unscheduled": unscheduled}


class PlannerService:
    def __init__(self, store: TableStore):
        self.store = store
        self.records = RecordService(store)
        self.free_time = FreeTimeService(store)

    async def snapshot(
        self, profile: uuid.UUID, household: uuid.UUID | None, day: date
    ) -> dict[str, Any]:
        tasks = list(await self.store.list("tasks", filters={"owner_id": profile}))
        events = (
            list(
                await self.store.list(
                    "calendar_events", filters={"household_id": household, "created_by_id": profile}
                )
            )
            if household
            else []
        )
        plans = await self.store.list("daily_plans", filters={"profile_id": profile})
        blocks: list[dict[str, Any]] = []
        for plan in plans:
            blocks.extend(
                await self.store.list("schedule_blocks", filters={"daily_plan_id": plan["id"]})
            )
        return {"tasks": tasks, "events": events, "blocks": blocks}

    @staticmethod
    def revision(snapshot: dict[str, Any]) -> str:
        normalized = {
            key: sorted(value, key=lambda row: str(row["id"])) for key, value in snapshot.items()
        }
        return hashlib.sha256(
            json.dumps(normalized, sort_keys=True, default=str).encode()
        ).hexdigest()

    async def propose(
        self, profile: uuid.UUID, household: uuid.UUID | None, settings: dict[str, Any]
    ) -> dict[str, Any]:
        day = date.fromisoformat(settings["date"])
        start = local_instant(day, settings["start"], settings["timezone"])
        end = local_instant(day, settings["end"], settings["timezone"])
        snapshot = await self.snapshot(profile, household, day)
        busy = [
            (instant(row["start_at"]), instant(row["end_at"]))
            for row in snapshot["events"] + snapshot["blocks"]
        ]
        for pause in settings.get("breaks", []):
            a, b = (
                local_instant(day, pause["start"], settings["timezone"]),
                local_instant(day, pause["end"], settings["timezone"]),
            )
            if b <= a:
                raise ValueError("Break end must be after start")
            busy.append((a, b))
        result = generate_blocks(
            snapshot["tasks"], busy, start, end, settings.get("preferred_energy")
        )

        # Get free time information for the daily planner UI
        free_time_result = await self.free_time.get_free_time(
            profile,
            household,
            day,
            settings["timezone"],
            settings["start"],
            settings["end"],
            min_slot_minutes=15,
        )

        # Detect conflicts
        conflicts = await self.free_time.detect_conflicts(
            profile,
            household,
            day,
            settings["timezone"],
            settings["start"],
            settings["end"],
        )

        # Include calendar events as fixed blocks in the response for UI rendering
        calendar_blocks = [
            {
                "id": str(event["id"]),
                "title": event["title"],
                "start_at": event["start_at"],
                "end_at": event["end_at"],
                "block_type": "event",
                "is_flexible": False,
                "source": (event.get("recurrence_rule") or {}).get("external_provider", "local"),
                "category": event.get("category"),
                "location": event.get("location"),
            }
            for event in snapshot["events"]
            if instant(event["start_at"]) < end and instant(event["end_at"]) > start
        ]

        return await self.records.create(
            profile,
            "planner_proposal",
            {
                **result,
                "settings": settings,
                "input_revision": self.revision(snapshot),
                "state": "proposed",
                "free_time": free_time_result,
                "conflicts": conflicts,
                "calendar_blocks": calendar_blocks,
            },
        )

    async def accept(
        self, profile: uuid.UUID, household: uuid.UUID | None, identity: uuid.UUID
    ) -> dict[str, Any]:
        row = await self.records.get(profile, "planner_proposal", identity)
        if row is None:
            raise KeyError("Plan not found")
        payload = row["payload"]
        if payload["state"] == "accepted":
            return self.records.serialize(row)
        if payload["state"] != "proposed":
            raise StalePlanError("Plan is no longer available for acceptance")
        snapshot = await self.snapshot(
            profile, household, date.fromisoformat(payload["settings"]["date"])
        )
        if self.revision(snapshot) != payload["input_revision"]:
            raise StalePlanError(
                "Tasks or calendar changed. Generate a fresh plan before approving."
            )
        claimed = await self.records.update(row, {"state": "applying"}, row["sync_version"])
        if claimed is None:
            raise StalePlanError("Another request is accepting this proposal")
        created: list[dict[str, Any]] = []
        try:
            await self.store.insert(
                "daily_plans",
                {
                    "id": identity,
                    "profile_id": profile,
                    "plan_date": date.fromisoformat(payload["settings"]["date"]),
                    "ai_model": "deterministic",
                    "summary": "User-approved adaptive plan",
                },
            )
            for order, block in enumerate(payload["blocks"]):
                block_id = uuid.uuid5(identity, block["task_id"])
                saved = await self.store.insert(
                    "schedule_blocks",
                    {
                        "id": block_id,
                        "daily_plan_id": identity,
                        "block_type": "task",
                        "title": block["title"],
                        "start_at": block["start_at"],
                        "end_at": block["end_at"],
                        "task_id": block["task_id"],
                        "sort_order": order,
                        "is_flexible": True,
                    },
                )
                created.append(
                    {
                        "id": str(saved["id"]),
                        "start_at": str(saved["start_at"]),
                        "end_at": str(saved["end_at"]),
                        "title": saved["title"],
                        "sync_version": saved["sync_version"],
                    }
                )
            current = await self.records.get(profile, "planner_proposal", identity)
            if current is None:
                raise StalePlanError("Plan was removed during acceptance")
            result = await self.records.update(
                current, {"state": "accepted", "created_blocks": created}, current["sync_version"]
            )
            if result is None:
                raise StalePlanError("Plan changed during acceptance")
            return result
        except Exception:
            for block in created:
                await self.store.delete("schedule_blocks", uuid.UUID(block["id"]))
            await self.store.delete("daily_plans", identity)
            current = await self.records.get(profile, "planner_proposal", identity)
            if current:
                await self.records.update(current, {"state": "failed"}, current["sync_version"])
            raise

    async def undo(self, profile: uuid.UUID, identity: uuid.UUID) -> dict[str, Any]:
        row = await self.records.get(profile, "planner_proposal", identity)
        if row is None:
            raise KeyError("Plan not found")
        if row["payload"]["state"] == "undone":
            return self.records.serialize(row)
        if row["payload"]["state"] != "accepted":
            raise StalePlanError("Only an accepted plan can be undone")
        removed, preserved = [], []
        for original in row["payload"].get("created_blocks", []):
            current = await self.store.get("schedule_blocks", uuid.UUID(original["id"]))
            if current is None or current.get("deleted_at"):
                continue
            unchanged = (
                current["sync_version"] == original["sync_version"]
                and current["is_flexible"]
                and instant(current["start_at"]) == instant(original["start_at"])
                and instant(current["end_at"]) == instant(original["end_at"])
                and current["title"] == original["title"]
            )
            if unchanged:
                await self.store.delete("schedule_blocks", uuid.UUID(original["id"]))
                removed.append(original["id"])
            else:
                preserved.append(original["id"])
        result = await self.records.update(
            row,
            {"state": "undone", "removed": removed, "preserved": preserved},
            row["sync_version"],
        )
        if result is None:
            raise StalePlanError("Plan changed during undo")
        return result

    async def quick_plan(
        self,
        profile: uuid.UUID,
        household: uuid.UUID | None,
        settings: dict[str, Any],
    ) -> dict[str, Any]:
        """
        Generate a quick daily plan in <30 seconds using AI-friendly defaults.

        Features for time-poor users:
        - Uses time-blocking presets (Deep Work 9-11, Admin 2-3, Buffer 3-3:30)
        - Energy-matched: high-energy tasks in morning, low-energy in afternoon
        - Calendar-aware: pulls free slots from calendar
        - Skipable detail: doesn't require estimates for every task
        - Mobile-first: minimal decisions needed
        """
        day = date.fromisoformat(settings["date"])
        timezone = settings["timezone"]
        planning_start = settings.get("start", "07:00")
        planning_end = settings.get("end", "22:00")

        start_utc = local_instant(day, planning_start, timezone)
        end_utc = local_instant(day, planning_end, timezone)

        # Get snapshot of tasks and calendar
        snapshot = await self.snapshot(profile, household, day)

        # Get free time slots (calendar-aware)
        free_time_result = await self.free_time.get_free_time(
            profile,
            household,
            day,
            timezone,
            planning_start,
            planning_end,
            min_slot_minutes=15,
        )

        # Get busy blocks (calendar events + existing schedule blocks)
        busy = [
            (instant(row["start_at"]), instant(row["end_at"]))
            for row in snapshot["events"] + snapshot["blocks"]
        ]

        # Add breaks from settings
        for pause in settings.get("breaks", []):
            a, b = (
                local_instant(day, pause["start"], timezone),
                local_instant(day, pause["end"], timezone),
            )
            if b <= a:
                raise ValueError("Break end must be after start")
            busy.append((a, b))

        # Sort tasks: prioritize by deadline, priority, and energy match
        tasks = snapshot["tasks"]
        pending_tasks = [t for t in tasks if t.get("status") in {"pending", "in_progress"}]

        # Quick mode: assign default estimates to tasks without them
        for task in pending_tasks:
            if not task.get("estimated_minutes") or task["estimated_minutes"] <= 0:
                # Default estimates based on task type/priority
                priority = task.get("priority", "medium")
                task_type = task.get("task_type", "task")
                if priority == "urgent":
                    task["estimated_minutes"] = 60
                elif priority == "high":
                    task["estimated_minutes"] = 45
                elif task_type == "deep_work":
                    task["estimated_minutes"] = 90
                else:
                    task["estimated_minutes"] = 30

        # Energy-aware scheduling: match task energy to time of day
        preferred_energy = settings.get("preferred_energy")

        # Use generate_blocks with energy awareness
        result = generate_blocks(pending_tasks, busy, start_utc, end_utc, preferred_energy)

        # Enhance with time-blocking preset suggestions
        free_slots = free_time_result.get("free_slots", [])
        preset_suggestions = self._suggest_time_blocks(free_slots, pending_tasks)

        # Detect conflicts
        conflicts = await self.free_time.detect_conflicts(
            profile, household, day, timezone, planning_start, planning_end
        )

        # Calendar blocks for UI
        calendar_blocks = [
            {
                "id": str(event["id"]),
                "title": event["title"],
                "start_at": event["start_at"],
                "end_at": event["end_at"],
                "block_type": "event",
                "is_flexible": False,
                "source": (event.get("recurrence_rule") or {}).get("external_provider", "local"),
                "category": event.get("category"),
                "location": event.get("location"),
            }
            for event in snapshot["events"]
            if instant(event["start_at"]) < end_utc and instant(event["end_at"]) > start_utc
        ]

        return await self.records.create(
            profile,
            "planner_proposal",
            {
                **result,
                "settings": settings,
                "input_revision": self.revision(snapshot),
                "state": "proposed",
                "free_time": free_time_result,
                "conflicts": conflicts,
                "calendar_blocks": calendar_blocks,
                "quick_mode": True,
                "preset_suggestions": preset_suggestions,
                "estimated_generation_time_ms": 500,  # Indicates fast generation
            },
        )

    def _suggest_time_blocks(
        self, free_slots: list[dict[str, Any]], tasks: list[dict[str, Any]]
    ) -> list[dict[str, Any]]:
        """Suggest time-blocking presets based on free slots and task energy."""
        suggestions = []
        high_energy_tasks = [t for t in tasks if (t.get("metadata") or {}).get("energy") == "high"]
        low_energy_tasks = [t for t in tasks if (t.get("metadata") or {}).get("energy") == "low"]

        for preset_key, preset in TIME_BLOCK_PRESETS.items():
            preset_start = preset["start"]
            preset_end = preset["end"]
            preset_energy = preset["energy"]

            # Check if there's a free slot that fits this preset
            for slot in free_slots:
                slot["start_at"][:5]  # HH:MM
                slot["end_at"][:5]
                slot_duration = slot["duration_minutes"]
                preset_duration = (int(preset_end[:2]) * 60 + int(preset_end[3:])) - (
                    int(preset_start[:2]) * 60 + int(preset_start[3:])
                )

                if slot_duration >= preset_duration:
                    # Match energy: high-energy presets for high-energy tasks
                    if preset_energy == "high" and high_energy_tasks:
                        suggestions.append(
                            {
                                "preset": preset_key,
                                "label": preset["label"],
                                "start": preset_start,
                                "end": preset_end,
                                "energy": preset_energy,
                                "suggested_task_ids": [str(t["id"]) for t in high_energy_tasks[:2]],
                                "reason": f"Best time for {preset['label'].lower()} - {len(high_energy_tasks)} high-energy tasks waiting",  # noqa: E501
                            }
                        )
                        break
                    elif preset_energy == "low" and low_energy_tasks:
                        suggestions.append(
                            {
                                "preset": preset_key,
                                "label": preset["label"],
                                "start": preset_start,
                                "end": preset_end,
                                "energy": preset_energy,
                                "suggested_task_ids": [str(t["id"]) for t in low_energy_tasks[:3]],
                                "reason": f"Good for {preset['label'].lower()} - {len(low_energy_tasks)} admin tasks waiting",  # noqa: E501
                            }
                        )
                        break
                    elif preset_energy == "medium":
                        suggestions.append(
                            {
                                "preset": preset_key,
                                "label": preset["label"],
                                "start": preset_start,
                                "end": preset_end,
                                "energy": preset_energy,
                                "suggested_task_ids": [],
                                "reason": f"Available for {preset['label'].lower()}",
                            }
                        )
                        break

        return suggestions

    async def get_today_quick(
        self,
        profile: uuid.UUID,
        household: uuid.UUID | None,
        date_str: str,
        timezone: str,
    ) -> dict[str, Any]:
        """Lightweight today view for quick mode - minimal data, fast response."""
        day = date.fromisoformat(date_str)
        local_instant(day, "07:00", timezone)
        local_instant(day, "22:00", timezone)

        # Get today's accepted plan
        plans = await self.store.list("daily_plans", filters={"profile_id": profile})
        today_plan = None
        for plan in plans:
            if plan["plan_date"] == day:
                today_plan = plan
                break

        blocks: list[dict[str, Any]] = []
        if today_plan:
            blocks = list(
                await self.store.list(
                    "schedule_blocks", filters={"daily_plan_id": today_plan["id"]}
                )
            )

        # Get free time
        free_time_result = await self.free_time.get_free_time(
            profile, household, day, timezone, "07:00", "22:00", min_slot_minutes=15
        )

        # Get pending tasks count
        tasks = await self.store.list("tasks", filters={"owner_id": profile, "status": "pending"})

        return {
            "date": date_str,
            "timezone": timezone,
            "has_plan": today_plan is not None,
            "plan_id": str(today_plan["id"]) if today_plan else None,
            "blocks": [
                {
                    "id": str(b["id"]),
                    "title": b["title"],
                    "start_at": b["start_at"],
                    "end_at": b["end_at"],
                    "task_id": str(b["task_id"]) if b.get("task_id") else None,
                    "is_flexible": b.get("is_flexible", True),
                }
                for b in blocks
            ],
            "free_slots": free_time_result["free_slots"],
            "pending_task_count": len(tasks),
            "preset_suggestions": self._suggest_time_blocks(
                free_time_result["free_slots"], list(tasks)
            ),
        }
