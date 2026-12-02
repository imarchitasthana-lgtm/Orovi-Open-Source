"""Proactive Scheduler — background jobs for AI coach triggers.

This service runs periodic checks to trigger proactive coaching:
- Morning briefings (at user's configured time)
- Weekly reviews (Sunday/Monday)
- Stuck detection (every 15 min during focus sessions)
- Celebration checks (after task completion, goal progress updates)
- Low-tech nudges (for users who haven't engaged with AI)

Designed to be called from a cron job or background worker.
"""

from __future__ import annotations

import uuid
from dataclasses import dataclass
from datetime import UTC, datetime, time, timedelta
from typing import Any

from orovi.application.ai.coach.coach_service import CoachResponse, CoachService
from orovi.application.services.growth_service import GrowthService
from orovi.infrastructure.storage.table_store import TableStore


@dataclass
class ProactiveTrigger:
    """A proactive coaching trigger ready to deliver."""

    profile_id: uuid.UUID
    trigger_type: str  # morning_briefing, weekly_review, stuck_nudge, celebrate, low_tech_nudge
    priority: int  # 1=high, 2=medium, 3=low
    payload: dict[str, Any]
    scheduled_for: datetime


class ProactiveScheduler:
    """Evaluates users and generates proactive coaching triggers."""

    def __init__(
        self,
        *,
        store: TableStore,
        coach_service: CoachService,
        growth_service: GrowthService,
    ) -> None:
        self._store = store
        self._coach = coach_service
        self._growth = growth_service

    async def evaluate_all_users(self, now: datetime | None = None) -> list[ProactiveTrigger]:
        """Evaluate all users and return triggers that should fire now."""
        now = now or datetime.now(UTC)
        triggers = []

        # Get all profiles that have AI enabled
        profiles = await self._get_ai_enabled_profiles()
        for profile in profiles:
            profile_id = uuid.UUID(str(profile["id"]))
            user_triggers = await self._evaluate_user(profile_id, now)
            triggers.extend(user_triggers)

        return triggers

    async def _get_ai_enabled_profiles(self) -> list[dict[str, Any]]:
        """Get profiles that have AI configured and enabled."""
        # Query product_records for ai_credentials with enabled=true
        rows = await self._store.list_bounded(
            "product_records",
            filters={"kind": "ai_credentials"},
            limit=1000,
        )
        enabled = []
        for row in rows:
            payload = row.get("payload", {})
            if payload.get("enabled") and payload.get("key"):
                enabled.append({"id": row["profile_id"]})
        return enabled

    async def _evaluate_user(self, profile_id: uuid.UUID, now: datetime) -> list[ProactiveTrigger]:
        """Evaluate a single user for proactive triggers."""
        triggers = []

        # Get user's AI settings for proactive preferences
        ai_settings = await self._get_ai_settings(profile_id)
        if not ai_settings.get("proactive_enabled", True):
            return []

        timezone = await self._get_user_timezone(profile_id)
        local_now = self._to_local(now, timezone)

        # 1. Morning briefing check
        morning_trigger = await self._check_morning_briefing(profile_id, local_now, ai_settings)
        if morning_trigger:
            triggers.append(morning_trigger)

        # 2. Weekly review check (Monday morning)
        weekly_trigger = await self._check_weekly_review(profile_id, local_now)
        if weekly_trigger:
            triggers.append(weekly_trigger)

        # 3. Stuck detection (only if user has active focus session)
        stuck_trigger = await self._check_stuck(profile_id, now)
        if stuck_trigger:
            triggers.append(stuck_trigger)

        # 4. Celebration check (after task completion or goal progress)
        celebrate_trigger = await self._check_celebration(profile_id)
        if celebrate_trigger:
            triggers.append(celebrate_trigger)

        # 5. Low-tech nudge (users who haven't used AI recently)
        low_tech_trigger = await self._check_low_tech_nudge(profile_id, now)
        if low_tech_trigger:
            triggers.append(low_tech_trigger)

        return triggers

    async def _get_ai_settings(self, profile_id: uuid.UUID) -> dict[str, Any]:
        """Get AI settings for a profile."""
        try:
            from orovi.application.ai.aisettings_service import AISettingsService

            settings_service = AISettingsService(self._store, None)  # type: ignore
            return await settings_service.get_or_default(profile_id)
        except Exception:
            return {}

    async def _get_user_timezone(self, profile_id: uuid.UUID) -> str:
        """Get user's timezone from growth identity."""
        identities = await self._growth.records.list(profile_id, "growth_identity")
        if identities:
            return str(identities[0].get("timezone", "UTC"))
        return "UTC"

    def _to_local(self, utc_dt: datetime, timezone: str) -> datetime:
        """Convert UTC datetime to user's local time (simplified)."""
        # In production, use zoneinfo properly
        try:
            from zoneinfo import ZoneInfo

            return utc_dt.astimezone(ZoneInfo(timezone))
        except Exception:
            return utc_dt

    async def _check_morning_briefing(
        self,
        profile_id: uuid.UUID,
        local_now: datetime,
        ai_settings: dict[str, Any],
    ) -> ProactiveTrigger | None:
        """Check if morning briefing should fire."""
        morning_time_str = ai_settings.get("morning_plan_time")
        if not morning_time_str:
            return None

        try:
            morning_time = time.fromisoformat(morning_time_str)
        except ValueError:
            return None

        # Check if it's morning briefing time (within 30 min window)
        target = datetime.combine(local_now.date(), morning_time)
        target_utc = target  # Simplified - would need proper tz conversion

        # Only trigger once per day
        last_briefing = await self._store.get(
            "ai_proactive_triggers",
            uuid.uuid5(profile_id, "morning_briefing"),
        )
        last_date = None
        if last_briefing:
            last_date = datetime.fromisoformat(str(last_briefing.get("last_fired", ""))).date()

        if last_date == local_now.date():
            return None  # Already sent today

        # Check if we're in the window (morning_time to morning_time + 2 hours)
        window_start = target
        window_end = target + timedelta(hours=2)

        if window_start <= local_now <= window_end:
            return ProactiveTrigger(
                profile_id=profile_id,
                trigger_type="morning_briefing",
                priority=1,
                payload={"briefing_type": "morning"},
                scheduled_for=target_utc,
            )

        return None

    async def _check_weekly_review(
        self,
        profile_id: uuid.UUID,
        local_now: datetime,
    ) -> ProactiveTrigger | None:
        """Check if weekly review should fire (Monday morning)."""
        # Only on Monday (weekday 0)
        if local_now.weekday() != 0:
            return None

        # Only in morning (6-10 AM)
        if not (6 <= local_now.hour <= 10):
            return None

        # Check if already sent this week
        last_review = await self._store.get(
            "ai_proactive_triggers",
            uuid.uuid5(profile_id, "weekly_review"),
        )
        if last_review:
            last_fired = datetime.fromisoformat(str(last_review.get("last_fired", "")))
            # Check if same ISO week
            if last_fired.isocalendar()[:2] == local_now.isocalendar()[:2]:
                return None

        return ProactiveTrigger(
            profile_id=profile_id,
            trigger_type="weekly_review",
            priority=1,
            payload={"briefing_type": "weekly"},
            scheduled_for=local_now,
        )

    async def _check_stuck(self, profile_id: uuid.UUID, now: datetime) -> ProactiveTrigger | None:
        """Check if user is stuck in a focus session."""
        # Find active focus session
        sessions = await self._store.list_bounded(
            "focus_sessions",
            filters={"profile_id": profile_id, "status": "in_progress"},
            limit=1,
        )
        if not sessions:
            return None

        session = sessions[0]
        started_at = session.get("started_at")
        if not started_at:
            return None

        started = datetime.fromisoformat(str(started_at).replace("Z", "+00:00"))
        duration_min = (now - started).total_seconds() / 60

        # Stuck if >30 min with interruptions, or >60 min
        interruptions = await self._store.list_bounded(
            "focus_interruptions",
            filters={"focus_session_id": session["id"]},
            limit=100,
        )
        interruption_count = len(interruptions)

        is_stuck = (duration_min > 30 and interruption_count >= 2) or duration_min > 60
        if not is_stuck:
            return None

        # Check cooldown (don't nudge more than once per 30 min)
        last_nudge = await self._store.get(
            "ai_proactive_triggers",
            uuid.uuid5(profile_id, f"stuck_{session['id']}"),
        )
        if last_nudge:
            last_fired = datetime.fromisoformat(str(last_nudge.get("last_fired", "")))
            if (now - last_fired).total_seconds() < 1800:  # 30 min
                return None

        return ProactiveTrigger(
            profile_id=profile_id,
            trigger_type="stuck_nudge",
            priority=2,
            payload={
                "session_id": str(session["id"]),
                "duration_minutes": int(duration_min),
                "interruption_count": interruption_count,
            },
            scheduled_for=now,
        )

    async def _check_celebration(self, profile_id: uuid.UUID) -> ProactiveTrigger | None:
        """Check for celebration-worthy milestones."""
        # This is typically triggered by events (task completion, goal progress)
        # rather than polled. But we can check for goal progress milestones.
        snapshot = await self._growth.snapshot(
            profile_id,
            datetime.now(UTC).date(),
            await self._get_user_timezone(profile_id),
        )

        goals = [g for g in snapshot.get("goals", []) if g["status"] == "active"]
        for goal in goals:
            progress = goal.get("progress_percent", 0)
            if progress >= 80 and progress < 100:
                # Check if we celebrated this milestone recently
                last_celebration = await self._store.get(
                    "ai_proactive_triggers",
                    uuid.uuid5(profile_id, f"celebrate_{goal['id']}"),
                )
                last_progress = (
                    last_celebration.get("payload", {}).get("progress", 0)
                    if last_celebration
                    else 0
                )
                if progress >= last_progress + 20:  # Every 20%
                    return ProactiveTrigger(
                        profile_id=profile_id,
                        trigger_type="celebration",
                        priority=2,
                        payload={
                            "type": "goal_progress",
                            "goal_id": goal["id"],
                            "title": goal["title"],
                            "progress": progress,
                        },
                        scheduled_for=datetime.now(UTC),
                    )

        return None

    async def _check_low_tech_nudge(
        self, profile_id: uuid.UUID, now: datetime
    ) -> ProactiveTrigger | None:
        """Nudge low-tech users who haven't engaged with AI."""
        # Check AI usage in last 7 days
        ai_turns = await self._growth.records.list(profile_id, "growth_ai_turns")
        recent_turns = [
            t
            for t in ai_turns
            if t.get("created_at")
            and (now - datetime.fromisoformat(str(t["created_at"]).replace("Z", "+00:00"))).days < 7
        ]

        if len(recent_turns) > 0:
            return None  # User has used AI recently

        # Check if user has been active in app (has tasks/goals)
        snapshot = await self._growth.snapshot(
            profile_id,
            now.date(),
            await self._get_user_timezone(profile_id),
        )
        active_goals = [g for g in snapshot.get("goals", []) if g["status"] == "active"]
        open_tasks = [
            t for t in snapshot.get("tasks", []) if t["status"] in {"pending", "in_progress"}
        ]

        if not active_goals and not open_tasks:
            return None  # Nothing to nudge about

        # Check cooldown (once per week)
        last_nudge = await self._store.get(
            "ai_proactive_triggers",
            uuid.uuid5(profile_id, "low_tech_nudge"),
        )
        if last_nudge:
            last_fired = datetime.fromisoformat(str(last_nudge.get("last_fired", "")))
            if (now - last_fired).days < 7:
                return None

        return ProactiveTrigger(
            profile_id=profile_id,
            trigger_type="low_tech_nudge",
            priority=3,
            payload={
                "message": "You have active goals but haven't tried the AI helper. Ask 'What should I do now?' for a simple answer.",  # noqa: E501
                "has_goals": len(active_goals) > 0,
                "has_tasks": len(open_tasks) > 0,
            },
            scheduled_for=now,
        )

    async def record_trigger_fired(self, trigger: ProactiveTrigger) -> None:
        """Record that a trigger was fired (for cooldown tracking)."""
        trigger_id = uuid.uuid5(trigger.profile_id, trigger.trigger_type)
        record = {
            "id": trigger_id,
            "profile_id": trigger.profile_id,
            "trigger_type": trigger.trigger_type,
            "last_fired": trigger.scheduled_for.isoformat(),
            "payload": trigger.payload,
        }
        if await self._store.get("ai_proactive_triggers", trigger_id):
            await self._store.update("ai_proactive_triggers", trigger_id, record)
        else:
            await self._store.insert("ai_proactive_triggers", record)

    async def deliver_trigger(
        self, trigger: ProactiveTrigger
    ) -> CoachResponse | dict[str, Any] | None:
        """Deliver a trigger by calling the coach service."""
        try:
            if trigger.trigger_type == "morning_briefing":
                return await self._coach.morning_briefing(trigger.profile_id)
            elif trigger.trigger_type == "weekly_review":
                return await self._coach.weekly_review(trigger.profile_id)
            elif trigger.trigger_type == "stuck_nudge":
                return await self._coach.stuck_nudge(trigger.profile_id)
            elif trigger.trigger_type == "celebration":
                return await self._coach.celebrate_progress(trigger.profile_id)
            elif trigger.trigger_type == "low_tech_nudge":
                # For low-tech nudge, we might want to send a notification instead
                return {"type": "notification", "payload": trigger.payload}
        except Exception:
            # Log but don't fail the scheduler
            from orovi.config import get_logger

            get_logger(__name__).exception(
                "proactive_trigger_delivery_failed",
                profile_id=str(trigger.profile_id),
                trigger_type=trigger.trigger_type,
            )
        return None
