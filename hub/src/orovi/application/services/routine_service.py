"""Flexible Routines application service.

Redesigned from "Habit Tracking" to support:
- Weekly targets (e.g., "3x/week") not daily streaks
- No streak pressure - missed days don't break anything
- Flexible scheduling - any days count, not fixed Mon/Wed/Fri
- Energy-aware - link routines to energy levels
- ADHD-friendly - body doubling, "just 2 min" minimum
- Recovery-first - "Missed a day? No problem, just continue"
- Gentle reminders only - optional, user-controlled
- Daily planner integration
"""

from __future__ import annotations

import uuid
from datetime import UTC, date, datetime, timedelta
from typing import Any

from orovi.application.dto.routine_dto import (
    DailyPlanRoutineSuggestions,
    RoutineCompletionCreate,
    RoutineCompletionResponse,
    RoutineCreate,
    RoutineResponse,
    RoutineSchedule,
    RoutineSuggestion,
    RoutineUpdate,
    WeeklyProgress,
)
from orovi.infrastructure.storage.table_store import TableStore

ROUTINE_TABLE = "routines"
COMPLETION_TABLE = "routine_completions"


class RoutineService:
    """Application service for Flexible Routines."""

    def __init__(self, primary_store: TableStore) -> None:
        self._primary = primary_store

    # -------------------------------------------------------------------------
    # CRUD Operations
    # -------------------------------------------------------------------------

    async def list_routines(
        self,
        profile_id: uuid.UUID,
        status: str | None = None,
        include_progress: bool = True,
    ) -> list[RoutineResponse]:
        """List all routines for a profile with optional weekly progress."""
        filters: dict[str, Any] = {"profile_id": profile_id}
        if status:
            filters["status"] = status

        rows = list(await self._primary.list(ROUTINE_TABLE, filters=filters))

        routines = []
        for row in rows:
            routine = await self._row_to_response(row, include_progress=include_progress)
            routines.append(routine)

        return routines

    async def get_routine(
        self, routine_id: uuid.UUID, profile_id: uuid.UUID, include_progress: bool = True
    ) -> RoutineResponse | None:
        """Get a single routine by ID, verifying ownership."""
        row = await self._primary.get(ROUTINE_TABLE, routine_id)
        if row is None or str(row.get("profile_id")) != str(profile_id):
            return None
        return await self._row_to_response(row, include_progress=include_progress)

    async def create_routine(
        self,
        data: RoutineCreate,
        creator_id: uuid.UUID,
        household_id: uuid.UUID,
    ) -> RoutineResponse:
        """Create a new flexible routine."""
        now = datetime.now(UTC)
        date.today()

        record = data.model_dump()
        record.update(
            {
                "household_id": household_id,
                "profile_id": creator_id,
                "created_by_id": creator_id,
                "status": "active",
                "created_at": now,
                "updated_at": now,
                "sync_version": 1,
                "sync_status": "synced",
                "deleted_at": None,
            }
        )

        # Ensure schedule is stored as JSON-serializable dict
        if "schedule" in record and hasattr(record["schedule"], "model_dump"):
            record["schedule"] = record["schedule"].model_dump()
        if "reminders" in record and hasattr(record["reminders"], "model_dump"):
            record["reminders"] = record["reminders"].model_dump()

        created = await self._primary.insert(ROUTINE_TABLE, record)
        return await self._row_to_response(created, include_progress=True)

    async def update_routine(
        self,
        routine_id: uuid.UUID,
        data: RoutineUpdate,
        profile_id: uuid.UUID,
    ) -> RoutineResponse | None:
        """Update a routine."""
        existing = await self._primary.get(ROUTINE_TABLE, routine_id)
        if existing is None or str(existing.get("profile_id")) != str(profile_id):
            return None

        update_data = data.model_dump(exclude_unset=True)
        if not update_data:
            return await self.get_routine(routine_id, profile_id)

        # Handle nested models
        if "schedule" in update_data and hasattr(update_data["schedule"], "model_dump"):
            update_data["schedule"] = update_data["schedule"].model_dump()
        if "reminders" in update_data and hasattr(update_data["reminders"], "model_dump"):
            update_data["reminders"] = update_data["reminders"].model_dump()

        update_data["updated_at"] = datetime.now(UTC)
        update_data["sync_version"] = existing.get("sync_version", 0) + 1

        updated = await self._primary.update(ROUTINE_TABLE, routine_id, update_data)
        if updated is None:
            return None

        return await self._row_to_response(updated, include_progress=True)

    async def delete_routine(self, routine_id: uuid.UUID, profile_id: uuid.UUID) -> bool:
        """Soft delete a routine (archive)."""
        existing = await self._primary.get(ROUTINE_TABLE, routine_id)
        if existing is None or str(existing.get("profile_id")) != str(profile_id):
            return False

        await self._primary.update(
            ROUTINE_TABLE,
            routine_id,
            {
                "status": "archived",
                "updated_at": datetime.now(UTC),
                "deleted_at": datetime.now(UTC),
                "sync_version": existing.get("sync_version", 0) + 1,
            },
        )
        return True

    # -------------------------------------------------------------------------
    # Completion Tracking (No Streaks!)
    # -------------------------------------------------------------------------

    async def complete_routine(
        self,
        routine_id: uuid.UUID,
        data: RoutineCompletionCreate,
        profile_id: uuid.UUID,
    ) -> RoutineCompletionResponse | None:
        """Record a routine completion. No streaks, just progress."""
        routine = await self._primary.get(ROUTINE_TABLE, routine_id)
        if routine is None or str(routine.get("profile_id")) != str(profile_id):
            return None

        completed_at = (
            datetime.fromisoformat(data.completed_at.replace("Z", "+00:00"))
            if data.completed_at
            else datetime.now(UTC)
        )
        completion_date = completed_at.date()

        # Check if already completed today (one per day max, but no penalty for missing)
        existing_completions = await self._primary.list(
            COMPLETION_TABLE,
            filters={"routine_id": routine_id, "completion_date": completion_date.isoformat()},
        )
        existing_completion = existing_completions[0] if existing_completions else None
        if existing_completion:
            # Update existing completion instead of creating duplicate
            updated = await self._primary.update(
                COMPLETION_TABLE,
                existing_completion["id"],
                {
                    "duration_minutes": data.duration_minutes,
                    "energy_level": data.energy_level,
                    "mood": data.mood,
                    "note": data.note,
                    "body_doubled": data.body_doubled,
                    "completed_at": completed_at,
                    "updated_at": datetime.now(UTC),
                },
            )
            return self._completion_to_response(updated) if updated is not None else None

        # Create new completion
        completion_record = {
            "routine_id": routine_id,
            "profile_id": profile_id,
            "completion_date": completion_date.isoformat(),
            "completed_at": completed_at,
            "duration_minutes": data.duration_minutes,
            "energy_level": data.energy_level,
            "mood": data.mood,
            "note": data.note,
            "body_doubled": data.body_doubled,
            "created_at": datetime.now(UTC),
            "updated_at": datetime.now(UTC),
            "sync_version": 1,
            "sync_status": "synced",
            "deleted_at": None,
        }

        created = await self._primary.insert(COMPLETION_TABLE, completion_record)
        return self._completion_to_response(created)

    async def get_completions(
        self,
        routine_id: uuid.UUID,
        profile_id: uuid.UUID,
        weeks_back: int = 8,
    ) -> list[RoutineCompletionResponse]:
        """Get recent completions for a routine."""
        routine = await self._primary.get(ROUTINE_TABLE, routine_id)
        if routine is None or str(routine.get("profile_id")) != str(profile_id):
            return []

        cutoff = date.today() - timedelta(weeks=weeks_back)
        rows = list(
            await self._primary.list(
                COMPLETION_TABLE,
                filters={"routine_id": routine_id},
            )
        )

        # Filter by date and sort
        def parse_date(val: Any) -> date:
            if isinstance(val, date):
                return val
            return date.fromisoformat(str(val))

        filtered = [
            r
            for r in rows
            if r.get("completion_date") and parse_date(r["completion_date"]) >= cutoff
        ]
        filtered.sort(key=lambda x: parse_date(x["completion_date"]), reverse=True)

        return [self._completion_to_response(r) for r in filtered]

    async def get_weekly_progress(
        self, routine_id: uuid.UUID, profile_id: uuid.UUID, week_start: date | None = None
    ) -> WeeklyProgress | None:
        """Get weekly progress for a routine. No streak calculation."""
        routine = await self._primary.get(ROUTINE_TABLE, routine_id)
        if routine is None or str(routine.get("profile_id")) != str(profile_id):
            return None

        schedule = routine.get("schedule", {})
        target = schedule.get("target_per_week", 3)

        # Default to current week (Monday-Sunday)
        if week_start is None:
            today = date.today()
            week_start = today - timedelta(days=today.weekday())  # Monday
        week_end = week_start + timedelta(days=6)

        # Get completions for this week
        completions = await self.get_completions(routine_id, profile_id, weeks_back=1)
        week_completions = [
            c
            for c in completions
            if week_start <= date.fromisoformat(c.completion_date) <= week_end
        ]

        completed_count = len(week_completions)
        is_on_track = completed_count >= target

        return WeeklyProgress(
            week_start=week_start.isoformat(),
            week_end=week_end.isoformat(),
            target=target,
            completed=completed_count,
            completions=week_completions,
            is_on_track=is_on_track,
        )

    async def get_this_week_progress(
        self, routine_id: uuid.UUID, profile_id: uuid.UUID
    ) -> WeeklyProgress | None:
        """Get progress for the current week."""
        today = date.today()
        week_start = today - timedelta(days=today.weekday())
        return await self.get_weekly_progress(routine_id, profile_id, week_start)

    # -------------------------------------------------------------------------
    # Daily Planner Integration
    # -------------------------------------------------------------------------

    async def get_daily_suggestions(
        self, profile_id: uuid.UUID, target_date: date, user_energy: str = "medium"
    ) -> DailyPlanRoutineSuggestions:
        """Get routine suggestions for daily planner integration.

        Suggests routines that:
        - Are active
        - Match user's current energy level
        - Are behind on weekly target
        - Haven't been done today yet
        """
        routines = await self.list_routines(profile_id, status="active", include_progress=False)
        today = target_date
        week_start = today - timedelta(days=today.weekday())
        week_start + timedelta(days=6)

        suggestions = []
        routines_behind = 0

        for routine in routines:
            schedule = routine.schedule
            target = schedule.target_per_week

            # Get this week's completions
            progress = await self.get_weekly_progress(routine.id, profile_id, week_start)
            if progress is None:
                continue

            completed_today = any(
                c.completion_date == today.isoformat() for c in progress.completions
            )

            # Skip if already done today
            if completed_today:
                continue

            # Check energy match
            routine_energy = schedule.energy_level
            energy_match = routine_energy == "any" or routine_energy == user_energy

            # Determine if behind target
            behind_target = progress.completed < target
            if behind_target:
                routines_behind += 1

            # Build reason
            reasons = []
            if behind_target:
                needed = target - progress.completed
                reasons.append(f"{needed} more this week to hit target")
            if energy_match:
                reasons.append(f"Good for {user_energy} energy")
            if schedule.min_duration_minutes <= 5:
                reasons.append("Quick start (2 min)")

            reason = "; ".join(reasons) if reasons else "Available for today"

            suggestions.append(
                RoutineSuggestion(
                    routine_id=routine.id,
                    title=routine.title,
                    category=routine.category,
                    energy_level=routine_energy,
                    min_duration_minutes=schedule.min_duration_minutes,
                    reason=reason,
                    body_doubling_available=routine.body_doubling_enabled,
                )
            )

        # Sort: behind target first, then energy match, then quick routines
        suggestions.sort(
            key=lambda s: (
                0 if "target" in s.reason else 1,
                0 if user_energy in s.reason or "any" in s.reason else 1,
                s.min_duration_minutes,
            )
        )

        return DailyPlanRoutineSuggestions(
            date=today.isoformat(),
            suggestions=suggestions,
            total_active_routines=len(routines),
            routines_behind_target=routines_behind,
        )

    # -------------------------------------------------------------------------
    # Helper Methods
    # -------------------------------------------------------------------------

    async def _row_to_response(
        self, row: dict[str, Any], include_progress: bool = True
    ) -> RoutineResponse:
        """Convert database row to RoutineResponse with optional progress."""
        schedule_data = row.get("schedule", {})
        reminders_data = row.get("reminders", {})

        schedule = (
            RoutineSchedule(**schedule_data)
            if schedule_data
            else RoutineSchedule(target_per_week=3)
        )
        reminders = ReminderSettings(**reminders_data) if reminders_data else ReminderSettings()

        this_week_progress = None
        last_7_days_completions = 0

        if include_progress:
            progress = await self.get_this_week_progress(row["id"], row["profile_id"])
            if progress:
                this_week_progress = progress
                last_7_days_completions = progress.completed

        return RoutineResponse(
            id=row["id"],
            profile_id=row["profile_id"],
            household_id=row["household_id"],
            created_by_id=row["created_by_id"],
            title=row["title"],
            description=row.get("description"),
            category=row.get("category", "custom"),
            schedule=schedule,
            reminders=reminders,
            body_doubling_enabled=row.get("body_doubling_enabled", False),
            linked_goal_id=row.get("linked_goal_id"),
            status=row.get("status", "active"),
            tags=row.get("tags", []),
            created_at=row["created_at"].isoformat()
            if isinstance(row.get("created_at"), datetime)
            else str(row.get("created_at")),
            updated_at=row["updated_at"].isoformat()
            if isinstance(row.get("updated_at"), datetime)
            else str(row.get("updated_at")),
            this_week_progress=this_week_progress,
            last_7_days_completions=last_7_days_completions,
        )

    def _completion_to_response(self, row: dict[str, Any]) -> RoutineCompletionResponse:
        """Convert completion row to response."""
        completion_date = row["completion_date"]
        if isinstance(completion_date, date):
            completion_date = completion_date.isoformat()
        return RoutineCompletionResponse(
            id=row["id"],
            routine_id=row["routine_id"],
            profile_id=row["profile_id"],
            completion_date=completion_date,
            completed_at=row["completed_at"].isoformat()
            if isinstance(row.get("completed_at"), datetime)
            else str(row.get("completed_at")),
            duration_minutes=row["duration_minutes"],
            energy_level=row["energy_level"],
            mood=row.get("mood"),
            note=row.get("note"),
            body_doubled=row.get("body_doubled", False),
        )

    # -------------------------------------------------------------------------
    # Reminder Support (Gentle, Optional)
    # -------------------------------------------------------------------------

    async def get_routines_needing_reminder(
        self, profile_id: uuid.UUID, current_time: datetime
    ) -> list[RoutineResponse]:
        """Get routines that should trigger a gentle reminder.

        Only returns routines where:
        - Reminders are enabled
        - User is behind on weekly target
        - It's the configured reminder time
        - Not already completed today
        """
        routines = await self.list_routines(profile_id, status="active", include_progress=False)
        results = []

        for routine in routines:
            reminders = routine.reminders
            if not reminders.enabled or reminders.time is None:
                continue

            # Parse reminder time string (HH:MM)
            try:
                reminder_hour, reminder_minute = map(int, reminders.time.split(":"))
            except (ValueError, AttributeError):
                continue

            # Check if it's reminder time (within 30 min window)
            current_local = current_time.time()
            time_diff = abs(
                (current_local.hour * 60 + current_local.minute)
                - (reminder_hour * 60 + reminder_minute)
            )
            if time_diff > 30:
                continue

            # Check weekly progress
            progress = await self.get_this_week_progress(routine.id, profile_id)
            if not progress or progress.is_on_track:
                continue

            # Check if already done today
            today = current_time.date().isoformat()
            if any(c.completion_date == today for c in progress.completions):
                continue

            results.append(routine)

        return results


# Import ReminderSettings for use in _row_to_response
from orovi.application.dto.routine_dto import ReminderSettings  # noqa: E402
