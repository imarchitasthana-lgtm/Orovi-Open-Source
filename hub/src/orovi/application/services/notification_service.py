"""NotificationService — enhanced with preferences, batching, quiet hours, multi-channel delivery."""  # noqa: E501

from __future__ import annotations

import uuid
from datetime import UTC, datetime, time, timedelta
from typing import Any
from zoneinfo import ZoneInfo

from orovi.infrastructure.storage.table_store import TableStore


class NotificationService:
    """Application service for notifications with preferences, batching, and multi-channel support."""  # noqa: E501

    TABLE = "notifications"
    PREF_TABLE = "notification_preferences"
    BATCH_TABLE = "notification_batches"

    def __init__(self, primary_store: TableStore) -> None:
        self._primary = primary_store

    # ---------------------------------------------------------------------
    # Core notification CRUD
    # ---------------------------------------------------------------------
    async def create(
        self,
        profile_id: uuid.UUID,
        *,
        type_: str,
        title: str,
        body: str,
        data: dict[str, Any] | None = None,
        channels: list[str] | None = None,
        scheduled_at: datetime | None = None,
        priority: str = "normal",
    ) -> dict[str, Any]:
        """Insert one notification for the caller."""
        record: dict[str, Any] = {
            "profile_id": profile_id,
            "type": type_,
            "title": title,
            "body": body,
            "data": data,
            "is_read": False,
            "channels": channels or ["in_app"],
            "scheduled_at": scheduled_at,
            "priority": priority,
            "sent_at": None,
            "delivery_status": "pending",
        }
        return await self._primary.insert(self.TABLE, record)

    async def create_batch(
        self,
        profile_id: uuid.UUID,
        notifications: list[dict[str, Any]],
    ) -> list[dict[str, Any]]:
        """Create multiple notifications at once."""
        results = []
        for n in notifications:
            result = await self.create(
                profile_id,
                type_=n["type"],
                title=n["title"],
                body=n["body"],
                data=n.get("data"),
                channels=n.get("channels"),
                scheduled_at=n.get("scheduled_at"),
                priority=n.get("priority", "normal"),
            )
            results.append(result)
        return results

    async def list_for_profile(
        self,
        profile_id: uuid.UUID,
        *,
        unread_only: bool = False,
        limit: int = 50,
        include_scheduled: bool = False,
    ) -> list[dict[str, Any]]:
        """Return the caller's notifications, newest first."""
        filters: dict[str, Any] = {"profile_id": profile_id}
        if unread_only:
            filters["is_read"] = False
        rows = list(await self._primary.list(self.TABLE, filters=filters))
        if not include_scheduled:
            now = datetime.now(UTC)
            rows = [
                r for r in rows if not r.get("scheduled_at") or instant(r["scheduled_at"]) <= now
            ]
        rows.sort(key=lambda r: r.get("created_at") or "", reverse=True)
        return rows[:limit]

    async def count_unread(self, profile_id: uuid.UUID) -> int:
        """Count the caller's unread notifications."""
        rows = await self.list_for_profile(profile_id, unread_only=True, limit=10_000)
        return len(rows)

    async def mark_read(
        self, profile_id: uuid.UUID, notification_id: uuid.UUID
    ) -> dict[str, Any] | None:
        """Mark one notification read; scoped to the caller."""
        row = await self._primary.get(self.TABLE, notification_id)
        if row is None or str(row.get("profile_id", "")) != str(profile_id):
            return None
        if row.get("is_read"):
            return row
        return await self._primary.update(
            self.TABLE,
            notification_id,
            {"is_read": True, "read_at": datetime.now(UTC)},
        )

    async def mark_all_read(self, profile_id: uuid.UUID) -> int:
        """Mark every unread notification read; returns the count."""
        rows = await self.list_for_profile(profile_id, unread_only=True, limit=10_000)
        now = datetime.now(UTC)
        count = 0
        for row in rows:
            await self._primary.update(self.TABLE, row["id"], {"is_read": True, "read_at": now})
            count += 1
        return count

    async def delete(self, profile_id: uuid.UUID, notification_id: uuid.UUID) -> bool:
        """Delete one notification; scoped to the caller."""
        row = await self._primary.get(self.TABLE, notification_id)
        if row is None or str(row.get("profile_id", "")) != str(profile_id):
            return False
        await self._primary.delete(self.TABLE, notification_id)
        return True

    # ---------------------------------------------------------------------
    # Preferences
    # ---------------------------------------------------------------------
    async def get_preference(
        self, profile_id: uuid.UUID, notification_type: str
    ) -> dict[str, Any] | None:
        """Get preference for a specific notification type."""
        rows = await self._primary.list(
            self.PREF_TABLE,
            filters={"profile_id": profile_id, "notification_type": notification_type},
        )
        return rows[0] if rows else None

    async def list_preferences(self, profile_id: uuid.UUID) -> list[dict[str, Any]]:
        """List all notification preferences for a profile."""
        rows = list(await self._primary.list(self.PREF_TABLE, filters={"profile_id": profile_id}))
        return rows

    async def upsert_preference(
        self,
        profile_id: uuid.UUID,
        notification_type: str,
        *,
        is_enabled: bool | None = None,
        channels: list[str] | None = None,
        quiet_hours: dict[str, Any] | None = None,
        batching: dict[str, Any] | None = None,
        timing: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        """Create or update a notification preference."""
        existing = await self.get_preference(profile_id, notification_type)
        now = datetime.now(UTC)

        if existing:
            updates: dict[str, Any] = {"updated_at": now}
            if is_enabled is not None:
                updates["is_enabled"] = is_enabled
            if channels is not None:
                updates["channels"] = channels
            if quiet_hours is not None:
                updates["quiet_hours"] = quiet_hours
            if batching is not None:
                updates["batching"] = batching
            if timing is not None:
                updates["timing"] = timing
            saved = await self._primary.update(self.PREF_TABLE, existing["id"], updates)
            if saved is None:
                raise ValueError("Notification preference changed. Try again.")
            return saved
        else:
            record: dict[str, Any] = {
                "profile_id": profile_id,
                "notification_type": notification_type,
                "is_enabled": is_enabled if is_enabled is not None else True,
                "channels": channels or ["in_app"],
                "quiet_hours": quiet_hours,
                "batching": batching,
                "timing": timing,
            }
            return await self._primary.insert(self.PREF_TABLE, record)

    async def initialize_default_preferences(self, profile_id: uuid.UUID) -> list[dict[str, Any]]:
        """Initialize default preferences for all notification types."""
        from orovi.infrastructure.database.models.all_models import NotificationType

        defaults = []
        for nt in NotificationType:
            existing = await self.get_preference(profile_id, nt.value)
            if not existing:
                # Default channels per type
                if nt.value in ("focus_session_start", "focus_session_end", "calendar_conflict"):
                    channels = ["in_app", "push"]
                elif nt.value in ("daily_plan_ready", "weekly_review_due", "goal_milestone"):
                    channels = ["in_app", "email"]
                elif nt.value == "routine_reminder":
                    channels = ["in_app"]
                else:
                    channels = ["in_app"]

                pref = await self.upsert_preference(
                    profile_id,
                    nt.value,
                    is_enabled=True,
                    channels=channels,
                )
                defaults.append(pref)
        return defaults

    # ---------------------------------------------------------------------
    # Delivery logic with quiet hours and batching
    # ---------------------------------------------------------------------
    def _is_quiet_hours(self, profile_tz: str, quiet_hours: dict[str, Any] | None) -> bool:
        """Check if current time falls within quiet hours."""
        if not quiet_hours or not quiet_hours.get("enabled", True):
            return False
        try:
            tz = ZoneInfo(quiet_hours.get("timezone", profile_tz))
            now = datetime.now(tz)
            start_str = quiet_hours.get("start", "22:00")
            end_str = quiet_hours.get("end", "07:00")
            start_time = time.fromisoformat(start_str)
            end_time = time.fromisoformat(end_str)
            current_time = now.time()

            if start_time <= end_time:
                return start_time <= current_time < end_time
            else:  # Overnight quiet hours (e.g., 22:00 - 07:00)
                return current_time >= start_time or current_time < end_time
        except Exception:
            return False

    def _should_batch(self, batching: dict[str, Any] | None, notification_type: str) -> bool:
        """Check if notification should be batched."""
        if not batching or not batching.get("enabled", False):
            return False
        # Don't batch urgent types
        urgent_types = {"focus_session_start", "focus_session_end", "calendar_conflict"}
        return notification_type not in urgent_types

    def _get_batch_key(self, profile_id: uuid.UUID, batching: dict[str, Any]) -> str:
        """Generate batch key based on frequency."""
        freq = batching.get("frequency", "daily")
        now = datetime.now(UTC)
        if freq == "daily":
            return f"{profile_id}:daily:{now.date().isoformat()}"
        elif freq == "weekly":
            week_start = now - timedelta(days=now.weekday())
            return f"{profile_id}:weekly:{week_start.date().isoformat()}"
        return f"{profile_id}:daily:{now.date().isoformat()}"

    async def queue_for_delivery(
        self,
        profile_id: uuid.UUID,
        notification_type: str,
        title: str,
        body: str,
        data: dict[str, Any] | None = None,
        channels_override: list[str] | None = None,
        priority: str = "normal",
    ) -> dict[str, Any] | None:
        """Queue a notification for delivery, respecting preferences, quiet hours, and batching."""
        pref = await self.get_preference(profile_id, notification_type)
        if not pref:
            # Initialize defaults if missing
            await self.initialize_default_preferences(profile_id)
            pref = await self.get_preference(profile_id, notification_type)

        if not pref or not pref.get("is_enabled", True):
            return None  # Notification type disabled

        channels = channels_override or pref.get("channels", ["in_app"])
        quiet_hours = pref.get("quiet_hours") or {}
        batching = pref.get("batching") or {}
        pref.get("timing")

        # Get profile timezone
        profile_row = await self._primary.get("profiles", profile_id)
        profile_tz = profile_row.get("timezone", "UTC") if profile_row else "UTC"

        # Check quiet hours
        if self._is_quiet_hours(profile_tz, quiet_hours):
            # Delay until quiet hours end
            tz = ZoneInfo(quiet_hours.get("timezone", profile_tz))
            now = datetime.now(tz)
            end_str = quiet_hours.get("end", "07:00")
            end_time = time.fromisoformat(end_str)
            next_delivery = datetime.combine(now.date(), end_time, tzinfo=tz)
            if next_delivery <= now:
                next_delivery += timedelta(days=1)
            scheduled_at = next_delivery.astimezone(UTC)
        else:
            scheduled_at = None

        # Check batching
        if self._should_batch(batching, notification_type):
            batch_key = self._get_batch_key(profile_id, batching)
            # Store in batch table for later digest delivery
            batch_record = {
                "profile_id": profile_id,
                "batch_key": batch_key,
                "notification_type": notification_type,
                "title": title,
                "body": body,
                "data": data,
                "channels": channels,
                "priority": priority,
                "created_at": datetime.now(UTC),
            }
            await self._primary.insert(self.BATCH_TABLE, batch_record)
            return {"batched": True, "batch_key": batch_key}

        # Deliver immediately (in-app always, others via external handlers)
        return await self.create(
            profile_id,
            type_=notification_type,
            title=title,
            body=body,
            data=data,
            channels=channels,
            scheduled_at=scheduled_at,
            priority=priority,
        )

    async def process_batches(self, profile_id: uuid.UUID | None = None) -> int:
        """Process batched notifications and send digests."""
        filters: dict[str, Any] = {}
        if profile_id:
            filters["profile_id"] = profile_id
        batches = list(await self._primary.list(self.BATCH_TABLE, filters=filters))

        # Group by batch_key
        grouped: dict[str, list[dict[str, Any]]] = {}
        for batch in batches:
            key = batch["batch_key"]
            grouped.setdefault(key, []).append(batch)

        sent = 0
        for _batch_key, items in grouped.items():
            if not items:
                continue
            # Create digest notification
            first = items[0]
            p_id = first["profile_id"]
            pref = await self.get_preference(p_id, first["notification_type"])
            channels = pref.get("channels", ["in_app"]) if pref else ["in_app"]

            if len(items) == 1:
                title = items[0]["title"]
                body = items[0]["body"]
            else:
                title = f"{len(items)} updates"
                body = "\n".join(f"• {item['title']}" for item in items[:5])
                if len(items) > 5:
                    body += f"\n• …and {len(items) - 5} more"

            await self.create(
                p_id,
                type_=first["notification_type"],
                title=title,
                body=body,
                data={"batched_items": [i["data"] for i in items if i.get("data")]},
                channels=channels,
                priority="low",
            )
            sent += 1

            # Clean up batch items
            for item in items:
                await self._primary.delete(self.BATCH_TABLE, item["id"])

        return sent

    # ---------------------------------------------------------------------
    # High-level notification triggers (called by other services)
    # ---------------------------------------------------------------------
    async def notify_daily_plan_ready(
        self, profile_id: uuid.UUID, plan_date: str, summary: str | None = None
    ) -> dict[str, Any] | None:
        return await self.queue_for_delivery(
            profile_id,
            "daily_plan_ready",
            "Your daily plan is ready",
            summary or f"Your plan for {plan_date} is ready to review.",
            data={"plan_date": plan_date},
            priority="normal",
        )

    async def notify_focus_session_start(
        self, profile_id: uuid.UUID, session_id: uuid.UUID, task_title: str | None = None
    ) -> dict[str, Any] | None:
        return await self.queue_for_delivery(
            profile_id,
            "focus_session_start",
            "Focus session started",
            f"Starting {'"' + task_title + '"' if task_title else 'focus session'} now.",
            data={"session_id": str(session_id), "task_title": task_title},
            priority="high",
        )

    async def notify_focus_session_end(
        self, profile_id: uuid.UUID, session_id: uuid.UUID, duration_minutes: int
    ) -> dict[str, Any] | None:
        return await self.queue_for_delivery(
            profile_id,
            "focus_session_end",
            "Focus session complete",
            f"Great work! You focused for {duration_minutes} minutes.",
            data={"session_id": str(session_id), "duration_minutes": duration_minutes},
            priority="normal",
        )

    async def notify_weekly_review_due(self, profile_id: uuid.UUID) -> dict[str, Any] | None:
        return await self.queue_for_delivery(
            profile_id,
            "weekly_review_due",
            "Weekly review time",
            "Take a few minutes to review your week and plan ahead.",
            data={},
            priority="normal",
        )

    async def notify_goal_milestone(
        self, profile_id: uuid.UUID, goal_id: uuid.UUID, milestone_title: str
    ) -> dict[str, Any] | None:
        return await self.queue_for_delivery(
            profile_id,
            "goal_milestone",
            "Milestone reached!",
            f"You've completed: {milestone_title}",
            data={"goal_id": str(goal_id), "milestone_title": milestone_title},
            priority="high",
        )

    async def notify_routine_reminder(
        self, profile_id: uuid.UUID, routine_id: uuid.UUID, routine_title: str
    ) -> dict[str, Any] | None:
        return await self.queue_for_delivery(
            profile_id,
            "routine_reminder",
            "Routine reminder",
            f"Time for: {routine_title}",
            data={"routine_id": str(routine_id)},
            priority="normal",
        )

    async def notify_calendar_conflict(
        self,
        profile_id: uuid.UUID,
        event_title: str,
        event_start: str,
        conflicting_title: str,
    ) -> dict[str, Any] | None:
        return await self.queue_for_delivery(
            profile_id,
            "calendar_conflict",
            "Calendar conflict detected",
            f'"{event_title}" at {event_start} conflicts with "{conflicting_title}"',
            data={"event_title": event_title, "conflicting_title": conflicting_title},
            priority="urgent",
            channels_override=["in_app", "push"],
        )


def instant(value: Any) -> datetime:
    parsed = (
        value
        if isinstance(value, datetime)
        else datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    )
    return parsed.replace(tzinfo=UTC) if parsed.tzinfo is None else parsed.astimezone(UTC)
