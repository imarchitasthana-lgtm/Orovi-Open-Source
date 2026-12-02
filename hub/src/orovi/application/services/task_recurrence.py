"""Calendar-based recurrence preserving local wall time and monthly anchors."""

import calendar
import uuid
from datetime import UTC, datetime, timedelta
from typing import Any
from zoneinfo import ZoneInfo


def next_occurrence(task: dict[str, Any], children: Any, changes: dict[str, Any]) -> Any:
    current = {**task, **changes}
    frequency = current.get("recurrence_freq", "none")
    if frequency == "none":
        return None
    if not current.get("deadline"):
        raise ValueError("Recurring tasks need a deadline")
    deadline = current["deadline"]
    if isinstance(deadline, str):
        deadline = datetime.fromisoformat(deadline.replace("Z", "+00:00"))
    if deadline.tzinfo is None:
        deadline = deadline.replace(tzinfo=UTC)
    rule = dict(current.get("recurrence_rule") or {})
    zone = ZoneInfo(rule.get("timezone", "UTC"))
    local = deadline.astimezone(zone)
    anchor = rule.get("anchor_day", local.day)
    if frequency in {"daily", "weekly"}:
        following = local + timedelta(days=1 if frequency == "daily" else 7)
    else:
        year, month = (local.year + 1, 1) if local.month == 12 else (local.year, local.month + 1)
        following = local.replace(
            year=year, month=month, day=min(anchor, calendar.monthrange(year, month)[1])
        )
    # Spring-forward nonexistent times normalize forward; fall-back chooses first occurrence.
    following = following.replace(fold=0).astimezone(UTC)
    allowed = {
        "household_id",
        "owner_id",
        "created_by_id",
        "assigned_to_id",
        "title",
        "description",
        "task_type",
        "priority",
        "estimated_minutes",
        "goal_id",
        "recurrence_freq",
    }
    result = {key: current[key] for key in allowed if key in current}
    result.update(
        id=uuid.uuid5(uuid.UUID(str(task["id"])), "next-occurrence"),
        deadline=following,
        status="pending",
        progress_percent=0,
        completed_at=None,
        recurrence_rule={
            **rule,
            "anchor_day": anchor,
            "series_id": rule.get("series_id", str(task["id"])),
            "previous_id": str(task["id"]),
        },
    )
    return result
