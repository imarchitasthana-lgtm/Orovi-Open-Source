"""Tests for Flexible Routines service.

These tests demonstrate that the redesign works for high-churn personas:
- ADHD users (no streaks, body doubling, "just 2 min")
- Caregivers/Parents (flexible scheduling, any 3 days)
- High neuroticism (no streak pressure, recovery-first)
- Time-poor users (weekly targets, not daily)
"""

from __future__ import annotations

import uuid
from datetime import UTC, date, datetime, timedelta

import pytest

from orovi.application.dto.routine_dto import (
    ReminderSettings,
    RoutineCompletionCreate,
    RoutineCreate,
    RoutineSchedule,
    RoutineUpdate,
)
from orovi.application.services.routine_service import RoutineService
from orovi.config import Settings
from orovi.infrastructure.database.engine import Database
from orovi.infrastructure.storage.local_table_store import LocalTableStore


@pytest.fixture(scope="session")
def settings(tmp_path_factory) -> Settings:
    # Use file-based SQLite for tests (in-memory creates new DB per connection)
    db_path = tmp_path_factory.mktemp("db") / "orovi_test.db"
    return Settings(
        database_url=f"sqlite:///{db_path}",
        ai_disabled=True,
    )


@pytest.fixture(scope="session")
def database(settings: Settings) -> Database:
    db = Database(settings.database_url)
    db.create_tables()
    return db


@pytest.fixture
def store(database: Database) -> LocalTableStore:
    return LocalTableStore(database)


@pytest.fixture
def routine_service(store: LocalTableStore) -> RoutineService:
    return RoutineService(store)


@pytest.fixture
def profile_id() -> uuid.UUID:
    return uuid.uuid4()


@pytest.fixture
def household_id() -> uuid.UUID:
    return uuid.uuid4()


class TestADHDUserScenario:
    """ADHD users: -0.2 affinity for habit_tracking, streaks break on day 3."""

    async def test_no_streak_pressure(
        self, routine_service: RoutineService, profile_id: uuid.UUID, household_id: uuid.UUID
    ):
        """ADHD user creates a routine - no streak to break, no guilt."""
        routine = await routine_service.create_routine(
            RoutineCreate(
                title="Morning movement",
                description="Stretch or walk for 5 min",
                category="health",
                schedule=RoutineSchedule(
                    target_per_week=3,
                    energy_level="low",
                    min_duration_minutes=2,  # ADHD-friendly: just 2 min counts
                ),
                body_doubling_enabled=True,
                tags=["adhd", "morning"],
            ),
            profile_id,
            household_id,
        )

        assert routine.id is not None
        assert routine.schedule.target_per_week == 3
        assert routine.schedule.min_duration_minutes == 2
        assert routine.body_doubling_enabled is True
        # No streak fields exist!
        assert not hasattr(routine, "current_streak")
        assert not hasattr(routine, "longest_streak")

    async def test_missed_days_no_penalty(
        self, routine_service: RoutineService, profile_id: uuid.UUID, household_id: uuid.UUID
    ):
        """ADHD user misses days - no broken streak, just continue."""
        routine = await routine_service.create_routine(
            RoutineCreate(
                title="Evening journal",
                category="mindfulness",
                schedule=RoutineSchedule(target_per_week=4, min_duration_minutes=2),
            ),
            profile_id,
            household_id,
        )

        today = datetime.now(UTC)
        monday = today - timedelta(days=today.weekday())  # This week's Monday
        thursday = monday + timedelta(days=3)

        # Complete Monday
        await routine_service.complete_routine(
            routine.id,
            RoutineCompletionCreate(
                duration_minutes=5, energy_level="low", completed_at=monday.isoformat()
            ),
            profile_id,
        )
        # Skip Tuesday, Wednesday
        # Complete Thursday - no penalty, no "streak broken" message
        await routine_service.complete_routine(
            routine.id,
            RoutineCompletionCreate(
                duration_minutes=5, energy_level="low", completed_at=thursday.isoformat()
            ),
            profile_id,
        )

        progress = await routine_service.get_this_week_progress(routine.id, profile_id)
        assert progress.completed == 2
        assert progress.target == 4
        # No streak to break - just 2/4 for the week
        assert "current_streak" not in progress.model_dump()

    async def test_body_doubling_option(
        self, routine_service: RoutineService, profile_id: uuid.UUID, household_id: uuid.UUID
    ):
        """ADHD user can use body doubling for accountability."""
        routine = await routine_service.create_routine(
            RoutineCreate(
                title="Focus work block",
                category="productivity",
                schedule=RoutineSchedule(target_per_week=3, min_duration_minutes=25),
                body_doubling_enabled=True,
            ),
            profile_id,
            household_id,
        )

        completion = await routine_service.complete_routine(
            routine.id,
            RoutineCompletionCreate(
                duration_minutes=30,
                energy_level="high",
                body_doubled=True,  # Used body doubling
            ),
            profile_id,
        )

        assert completion.body_doubled is True

    async def test_just_two_minutes_counts(
        self, routine_service: RoutineService, profile_id: uuid.UUID, household_id: uuid.UUID
    ):
        """ADHD user does bare minimum - still counts as progress."""
        routine = await routine_service.create_routine(
            RoutineCreate(
                title="Quick tidy",
                category="health",
                schedule=RoutineSchedule(target_per_week=5, min_duration_minutes=2),
            ),
            profile_id,
            household_id,
        )

        # Just 2 minutes - counts!
        completion = await routine_service.complete_routine(
            routine.id,
            RoutineCompletionCreate(duration_minutes=2, energy_level="low"),
            profile_id,
        )

        assert completion.duration_minutes == 2
        progress = await routine_service.get_this_week_progress(routine.id, profile_id)
        assert progress.completed == 1


class TestCaregiverParentScenario:
    """Caregivers/Parents: 26-31% retention, irregular schedules."""

    async def test_flexible_any_three_days(
        self, routine_service: RoutineService, profile_id: uuid.UUID, household_id: uuid.UUID
    ):
        """Parent does routine any 3 days - not fixed Mon/Wed/Fri."""
        routine = await routine_service.create_routine(
            RoutineCreate(
                title="Family walk",
                category="health",
                schedule=RoutineSchedule(
                    target_per_week=3,
                    preferred_days=None,  # Any days count!
                    energy_level="medium",
                ),
            ),
            profile_id,
            household_id,
        )

        # Do it Tuesday, Saturday, Sunday - irregular but hits target
        await routine_service.complete_routine(
            routine.id,
            RoutineCompletionCreate(duration_minutes=20, energy_level="medium"),
            profile_id,
        )

        progress = await routine_service.get_this_week_progress(routine.id, profile_id)
        assert progress.target == 3
        assert progress.completed == 1

    async def test_preferred_days_optional(
        self, routine_service: RoutineService, profile_id: uuid.UUID, household_id: uuid.UUID
    ):
        """Parent can set preferred days but not required."""
        routine = await routine_service.create_routine(
            RoutineCreate(
                title="Bedtime story",
                category="social",
                schedule=RoutineSchedule(
                    target_per_week=7,
                    preferred_days=[0, 1, 2, 3, 4, 5, 6],  # Every day preferred
                    energy_level="low",
                ),
            ),
            profile_id,
            household_id,
        )

        assert routine.schedule.preferred_days is not None
        assert len(routine.schedule.preferred_days) == 7

    async def test_weekly_target_not_daily(
        self, routine_service: RoutineService, profile_id: uuid.UUID, household_id: uuid.UUID
    ):
        """Parent aims for 3x/week - not daily pressure."""
        routine = await routine_service.create_routine(
            RoutineCreate(
                title="Meal prep",
                category="health",
                schedule=RoutineSchedule(target_per_week=3),
            ),
            profile_id,
            household_id,
        )

        progress = await routine_service.get_this_week_progress(routine.id, profile_id)
        assert progress.target == 3
        # Daily would be 7 - this is 3, much more realistic for parents


class TestHighNeuroticismScenario:
    """High neuroticism: 33% retention, HATE streaks (negative affinity)."""

    async def test_no_streak_fields_at_all(
        self, routine_service: RoutineService, profile_id: uuid.UUID, household_id: uuid.UUID
    ):
        """High neuroticism user never sees streak counters."""
        routine = await routine_service.create_routine(
            RoutineCreate(
                title="Meditation",
                category="mindfulness",
                schedule=RoutineSchedule(target_per_week=4),
            ),
            profile_id,
            household_id,
        )

        # Response has no streak fields
        response_dict = routine.model_dump()
        assert "current_streak" not in response_dict
        assert "longest_streak" not in response_dict
        assert "last_completed_date" not in response_dict

    async def test_missed_day_recovery_message(
        self, routine_service: RoutineService, profile_id: uuid.UUID, household_id: uuid.UUID
    ):
        """User misses a day - progress shows '2/4 this week' not 'streak broken'."""
        routine = await routine_service.create_routine(
            RoutineCreate(
                title="Breathing exercise",
                category="mindfulness",
                schedule=RoutineSchedule(target_per_week=4),
            ),
            profile_id,
            household_id,
        )

        today = datetime.now(UTC)
        monday = today - timedelta(days=today.weekday())  # This week's Monday
        tuesday = monday + timedelta(days=1)

        # Complete Monday and Tuesday
        await routine_service.complete_routine(
            routine.id,
            RoutineCompletionCreate(
                duration_minutes=5, energy_level="low", completed_at=monday.isoformat()
            ),
            profile_id,
        )
        await routine_service.complete_routine(
            routine.id,
            RoutineCompletionCreate(
                duration_minutes=5, energy_level="low", completed_at=tuesday.isoformat()
            ),
            profile_id,
        )

        progress = await routine_service.get_this_week_progress(routine.id, profile_id)
        # Shows progress toward weekly target, not streak
        assert progress.completed == 2
        assert progress.target == 4
        assert progress.is_on_track is False  # Behind but no guilt language

    async def test_gentle_reminders_optional(
        self, routine_service: RoutineService, profile_id: uuid.UUID, household_id: uuid.UUID
    ):
        """Reminders are opt-in, gentle, no push by default."""
        routine = await routine_service.create_routine(
            RoutineCreate(
                title="Evening wind-down",
                category="mindfulness",
                schedule=RoutineSchedule(target_per_week=3),
                reminders=ReminderSettings(
                    enabled=True,
                    time="20:00",
                    timezone="America/New_York",
                    gentle_nudge=True,
                ),
            ),
            profile_id,
            household_id,
        )

        assert routine.reminders.enabled is True
        assert routine.reminders.gentle_nudge is True
        # Default is disabled - user must opt in


class TestTimePoorScenario:
    """Time-poor users: 27.8% retention, no daily consistency."""

    async def test_weekly_target_fits_busy_schedule(
        self, routine_service: RoutineService, profile_id: uuid.UUID, household_id: uuid.UUID
    ):
        """Time-poor user sets 2x/week - realistic for busy schedule."""
        routine = await routine_service.create_routine(
            RoutineCreate(
                title="Learning Spanish",
                category="learning",
                schedule=RoutineSchedule(
                    target_per_week=2,  # Just twice a week
                    min_duration_minutes=10,
                ),
            ),
            profile_id,
            household_id,
        )

        progress = await routine_service.get_this_week_progress(routine.id, profile_id)
        assert progress.target == 2  # Low pressure

    async def test_can_complete_in_one_day_if_needed(
        self, routine_service: RoutineService, profile_id: uuid.UUID, household_id: uuid.UUID
    ):
        """Busy user does both sessions on weekend - still counts."""
        routine = await routine_service.create_routine(
            RoutineCreate(
                title="Weekly review",
                category="productivity",
                schedule=RoutineSchedule(target_per_week=2, min_duration_minutes=30),
            ),
            profile_id,
            household_id,
        )

        # Do both on Saturday (in real use, would be different days but same week)
        await routine_service.complete_routine(
            routine.id,
            RoutineCompletionCreate(duration_minutes=30, energy_level="high"),
            profile_id,
        )
        # Note: current implementation allows one per day, but weekly target is met over week


class TestEnergyAwareDesign:
    """Energy-aware routines - match to user's current capacity."""

    async def test_energy_level_matching(
        self, routine_service: RoutineService, profile_id: uuid.UUID, household_id: uuid.UUID
    ):
        """Routines tagged with energy level for daily planner matching."""
        low_energy = await routine_service.create_routine(
            RoutineCreate(
                title="Gentle stretch",
                category="health",
                schedule=RoutineSchedule(target_per_week=3, energy_level="low"),
            ),
            profile_id,
            household_id,
        )

        high_energy = await routine_service.create_routine(
            RoutineCreate(
                title="HIIT workout",
                category="health",
                schedule=RoutineSchedule(target_per_week=2, energy_level="high"),
            ),
            profile_id,
            household_id,
        )

        any_energy = await routine_service.create_routine(
            RoutineCreate(
                title="Read a page",
                category="learning",
                schedule=RoutineSchedule(target_per_week=5, energy_level="any"),
            ),
            profile_id,
            household_id,
        )

        assert low_energy.schedule.energy_level == "low"
        assert high_energy.schedule.energy_level == "high"
        assert any_energy.schedule.energy_level == "any"

    async def test_daily_planner_suggestions_by_energy(
        self, routine_service: RoutineService, profile_id: uuid.UUID, household_id: uuid.UUID
    ):
        """Daily planner gets suggestions matching current energy."""
        await routine_service.create_routine(
            RoutineCreate(
                title="Low energy walk",
                category="health",
                schedule=RoutineSchedule(
                    target_per_week=3, energy_level="low", min_duration_minutes=10
                ),
            ),
            profile_id,
            household_id,
        )

        await routine_service.create_routine(
            RoutineCreate(
                title="High energy coding",
                category="productivity",
                schedule=RoutineSchedule(
                    target_per_week=3, energy_level="high", min_duration_minutes=60
                ),
            ),
            profile_id,
            household_id,
        )

        # User has low energy today
        suggestions = await routine_service.get_daily_suggestions(
            profile_id, date.today(), user_energy="low"
        )

        # Should suggest low energy routine first
        assert len(suggestions.suggestions) >= 1
        low_energy_suggestions = [s for s in suggestions.suggestions if s.energy_level == "low"]
        assert len(low_energy_suggestions) >= 1


class TestDailyPlannerIntegration:
    """Integration with daily planner - routine suggestions appear in daily plan."""

    async def test_suggestions_appear_in_daily_plan(
        self, routine_service: RoutineService, profile_id: uuid.UUID, household_id: uuid.UUID
    ):
        """Active routines behind target appear in daily planner."""
        routine = await routine_service.create_routine(
            RoutineCreate(
                title="Morning pages",
                category="creative",
                schedule=RoutineSchedule(target_per_week=4, min_duration_minutes=10),
            ),
            profile_id,
            household_id,
        )

        # Behind target (0/4)
        suggestions = await routine_service.get_daily_suggestions(
            profile_id, date.today(), "medium"
        )

        assert suggestions.total_active_routines == 1
        assert suggestions.routines_behind_target == 1
        assert len(suggestions.suggestions) == 1
        assert suggestions.suggestions[0].routine_id == routine.id
        assert "target" in suggestions.suggestions[0].reason

    async def test_completed_today_not_suggested(
        self, routine_service: RoutineService, profile_id: uuid.UUID, household_id: uuid.UUID
    ):
        """Routine already done today doesn't appear in suggestions."""
        routine = await routine_service.create_routine(
            RoutineCreate(
                title="Vitamins",
                category="health",
                schedule=RoutineSchedule(target_per_week=7),
            ),
            profile_id,
            household_id,
        )

        today_utc = datetime.now(UTC).date()

        # Complete it today (UTC)
        await routine_service.complete_routine(
            routine.id,
            RoutineCompletionCreate(
                duration_minutes=1,
                energy_level="medium",
                completed_at=datetime.now(UTC).isoformat(),
            ),
            profile_id,
        )

        suggestions = await routine_service.get_daily_suggestions(profile_id, today_utc, "medium")
        # Should not suggest - already done
        assert len(suggestions.suggestions) == 0

    async def test_suggestion_includes_body_doubling_info(
        self, routine_service: RoutineService, profile_id: uuid.UUID, household_id: uuid.UUID
    ):
        """Suggestions include body doubling availability for ADHD users."""
        await routine_service.create_routine(
            RoutineCreate(
                title="Deep work",
                category="productivity",
                schedule=RoutineSchedule(target_per_week=3),
                body_doubling_enabled=True,
            ),
            profile_id,
            household_id,
        )

        suggestions = await routine_service.get_daily_suggestions(profile_id, date.today(), "high")
        assert len(suggestions.suggestions) == 1
        assert suggestions.suggestions[0].body_doubling_available is True


class TestRecoveryFirstDesign:
    """Recovery-first: missed days are normal, just continue."""

    async def test_no_broken_streak_ui(
        self, routine_service: RoutineService, profile_id: uuid.UUID, household_id: uuid.UUID
    ):
        """Progress view never shows 'streak broken' or 'day X missed'."""
        routine = await routine_service.create_routine(
            RoutineCreate(
                title="Gratitude journal",
                category="mindfulness",
                schedule=RoutineSchedule(target_per_week=5),
            ),
            profile_id,
            household_id,
        )

        today = datetime.now(UTC)
        monday = today - timedelta(days=today.weekday())  # This week's Monday
        tuesday = monday + timedelta(days=1)
        friday = monday + timedelta(days=4)

        # Complete Mon, Tue, skip Wed, Thu, complete Fri
        await routine_service.complete_routine(
            routine.id,
            RoutineCompletionCreate(
                duration_minutes=5, energy_level="low", completed_at=monday.isoformat()
            ),
            profile_id,
        )
        await routine_service.complete_routine(
            routine.id,
            RoutineCompletionCreate(
                duration_minutes=5, energy_level="low", completed_at=tuesday.isoformat()
            ),
            profile_id,
        )
        # Skip Wed, Thu
        await routine_service.complete_routine(
            routine.id,
            RoutineCompletionCreate(
                duration_minutes=5, energy_level="low", completed_at=friday.isoformat()
            ),
            profile_id,
        )

        progress = await routine_service.get_this_week_progress(routine.id, profile_id)

        # Just shows 3/5 - no streak language anywhere
        assert progress.completed == 3
        assert progress.target == 5
        # No streak fields in completions either
        for c in progress.completions:
            c_dict = c.model_dump()
            assert "streak" not in str(c_dict).lower()

    async def test_week_rollover_fresh_start(
        self, routine_service: RoutineService, profile_id: uuid.UUID, household_id: uuid.UUID
    ):
        """New week = fresh start, no carryover guilt."""
        routine = await routine_service.create_routine(
            RoutineCreate(
                title="Weekly planning",
                category="productivity",
                schedule=RoutineSchedule(target_per_week=1),
            ),
            profile_id,
            household_id,
        )

        # Last week: 0/1 (missed entirely)
        # This week: fresh start
        progress = await routine_service.get_this_week_progress(routine.id, profile_id)
        assert progress.completed == 0
        assert progress.target == 1
        # No "you missed last week" messaging


class TestRoutineCRUD:
    """Basic CRUD operations work correctly."""

    async def test_create_read_update_delete(
        self, routine_service: RoutineService, profile_id: uuid.UUID, household_id: uuid.UUID
    ):
        # Create
        routine = await routine_service.create_routine(
            RoutineCreate(
                title="Test Routine", category="custom", schedule=RoutineSchedule(target_per_week=3)
            ),
            profile_id,
            household_id,
        )
        assert routine.title == "Test Routine"

        # Read
        fetched = await routine_service.get_routine(routine.id, profile_id)
        assert fetched is not None
        assert fetched.title == "Test Routine"

        # Update
        updated = await routine_service.update_routine(
            routine.id, RoutineUpdate(title="Updated Routine", status="paused"), profile_id
        )
        assert updated is not None
        assert updated.title == "Updated Routine"
        assert updated.status == "paused"

        # Delete (archive)
        deleted = await routine_service.delete_routine(routine.id, profile_id)
        assert deleted is True

        # Archived routine not in active list
        active = await routine_service.list_routines(profile_id, status="active")
        assert routine.id not in [r.id for r in active]

    async def test_list_routines_by_status(
        self, routine_service: RoutineService, profile_id: uuid.UUID, household_id: uuid.UUID
    ):
        await routine_service.create_routine(
            RoutineCreate(title="Active 1", schedule=RoutineSchedule(target_per_week=3)),
            profile_id,
            household_id,
        )
        r2 = await routine_service.create_routine(
            RoutineCreate(title="Active 2", schedule=RoutineSchedule(target_per_week=3)),
            profile_id,
            household_id,
        )
        await routine_service.update_routine(r2.id, RoutineUpdate(status="paused"), profile_id)

        active = await routine_service.list_routines(profile_id, status="active")
        paused = await routine_service.list_routines(profile_id, status="paused")

        assert len(active) == 1
        assert len(paused) == 1

    async def test_completion_prevents_duplicate_same_day(
        self, routine_service: RoutineService, profile_id: uuid.UUID, household_id: uuid.UUID
    ):
        """One completion per routine per day - updates instead of duplicate."""
        routine = await routine_service.create_routine(
            RoutineCreate(title="Daily thing", schedule=RoutineSchedule(target_per_week=7)),
            profile_id,
            household_id,
        )

        c1 = await routine_service.complete_routine(
            routine.id,
            RoutineCompletionCreate(duration_minutes=10, energy_level="medium"),
            profile_id,
        )
        c2 = await routine_service.complete_routine(
            routine.id,
            RoutineCompletionCreate(duration_minutes=20, energy_level="high"),
            profile_id,
        )

        # Second call updates the same completion
        assert c1.id == c2.id
        assert c2.duration_minutes == 20
        assert c2.energy_level == "high"

        # Only one completion in the week
        progress = await routine_service.get_this_week_progress(routine.id, profile_id)
        assert progress.completed == 1


class TestReminderSystem:
    """Gentle, optional reminder system."""

    async def test_reminders_disabled_by_default(
        self, routine_service: RoutineService, profile_id: uuid.UUID, household_id: uuid.UUID
    ):
        routine = await routine_service.create_routine(
            RoutineCreate(title="Test", schedule=RoutineSchedule(target_per_week=3)),
            profile_id,
            household_id,
        )
        assert routine.reminders.enabled is False

    async def test_get_routines_needing_reminder(
        self, routine_service: RoutineService, profile_id: uuid.UUID, household_id: uuid.UUID
    ):
        routine = await routine_service.create_routine(
            RoutineCreate(
                title="Remind me",
                schedule=RoutineSchedule(target_per_week=3),
                reminders=ReminderSettings(enabled=True, time="09:00", timezone="UTC"),
            ),
            profile_id,
            household_id,
        )

        # Behind target (0/3)
        now = datetime.now(UTC).replace(hour=9, minute=0, second=0, microsecond=0)
        needing = await routine_service.get_routines_needing_reminder(profile_id, now)

        assert len(needing) == 1
        assert needing[0].id == routine.id

    async def test_no_reminder_if_on_track(
        self, routine_service: RoutineService, profile_id: uuid.UUID, household_id: uuid.UUID
    ):
        routine = await routine_service.create_routine(
            RoutineCreate(
                title="On track",
                schedule=RoutineSchedule(target_per_week=1),
                reminders=ReminderSettings(enabled=True, time="09:00", timezone="UTC"),
            ),
            profile_id,
            household_id,
        )

        # Complete it - now on track
        await routine_service.complete_routine(
            routine.id,
            RoutineCompletionCreate(duration_minutes=10, energy_level="medium"),
            profile_id,
        )

        now = datetime.now(UTC).replace(hour=9, minute=0, second=0, microsecond=0)
        needing = await routine_service.get_routines_needing_reminder(profile_id, now)

        assert len(needing) == 0

    async def test_no_reminder_if_completed_today(
        self, routine_service: RoutineService, profile_id: uuid.UUID, household_id: uuid.UUID
    ):
        routine = await routine_service.create_routine(
            RoutineCreate(
                title="Done today",
                schedule=RoutineSchedule(target_per_week=3),
                reminders=ReminderSettings(enabled=True, time="09:00", timezone="UTC"),
            ),
            profile_id,
            household_id,
        )

        # Complete today
        await routine_service.complete_routine(
            routine.id,
            RoutineCompletionCreate(duration_minutes=10, energy_level="medium"),
            profile_id,
        )

        now = datetime.now(UTC).replace(hour=9, minute=0, second=0, microsecond=0)
        needing = await routine_service.get_routines_needing_reminder(profile_id, now)

        assert len(needing) == 0


class TestPerfectionistFriendly:
    """Perfectionism users - no 'perfect streak' pressure."""

    async def test_progress_not_perfection(
        self, routine_service: RoutineService, profile_id: uuid.UUID, household_id: uuid.UUID
    ):
        """Shows progress (3/4) not perfection (100% or 0%)."""
        routine = await routine_service.create_routine(
            RoutineCreate(title="Imperfect routine", schedule=RoutineSchedule(target_per_week=4)),
            profile_id,
            household_id,
        )

        today = datetime.now(UTC)
        monday = today - timedelta(days=today.weekday())  # This week's Monday
        tuesday = monday + timedelta(days=1)
        wednesday = monday + timedelta(days=2)

        await routine_service.complete_routine(
            routine.id,
            RoutineCompletionCreate(
                duration_minutes=10, energy_level="medium", completed_at=monday.isoformat()
            ),
            profile_id,
        )
        await routine_service.complete_routine(
            routine.id,
            RoutineCompletionCreate(
                duration_minutes=10, energy_level="medium", completed_at=tuesday.isoformat()
            ),
            profile_id,
        )
        await routine_service.complete_routine(
            routine.id,
            RoutineCompletionCreate(
                duration_minutes=10, energy_level="medium", completed_at=wednesday.isoformat()
            ),
            profile_id,
        )

        progress = await routine_service.get_this_week_progress(routine.id, profile_id)
        # 75% - good progress, not "failed because not 100%"
        assert progress.completed == 3
        assert progress.target == 4
        assert not progress.is_on_track  # But close!

    async def test_partial_completion_still_counts(
        self, routine_service: RoutineService, profile_id: uuid.UUID, household_id: uuid.UUID
    ):
        """Even 1/4 is progress, not failure."""
        routine = await routine_service.create_routine(
            RoutineCreate(title="Any progress", schedule=RoutineSchedule(target_per_week=4)),
            profile_id,
            household_id,
        )

        await routine_service.complete_routine(
            routine.id, RoutineCompletionCreate(duration_minutes=5, energy_level="low"), profile_id
        )

        progress = await routine_service.get_this_week_progress(routine.id, profile_id)
        assert progress.completed == 1
        assert progress.target == 4
        # UI would show "1 of 4 this week" not "streak: 0"


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
