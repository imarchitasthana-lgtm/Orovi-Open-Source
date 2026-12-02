"""Unit tests for FreeTimeService."""

import uuid
from datetime import UTC, date, datetime
from unittest.mock import AsyncMock

import pytest

from orovi.application.services.free_time_service import FreeTimeService, instant, local_instant


@pytest.fixture
def mock_store():
    store = AsyncMock()
    store.list = AsyncMock(return_value=[])
    store.get = AsyncMock(return_value=None)
    return store


@pytest.fixture
def free_time_service(mock_store):
    return FreeTimeService(mock_store)


def test_instant_parses_iso_string():
    dt = instant("2026-01-15T10:00:00Z")
    assert dt == datetime(2026, 1, 15, 10, 0, 0, tzinfo=UTC)


def test_instant_parses_datetime_object():
    dt = instant(datetime(2026, 1, 15, 10, 0, 0, tzinfo=UTC))
    assert dt == datetime(2026, 1, 15, 10, 0, 0, tzinfo=UTC)


def test_local_instant_creates_utc_datetime():
    dt = local_instant(date(2026, 1, 15), "07:00", "UTC")
    assert dt == datetime(2026, 1, 15, 7, 0, 0, tzinfo=UTC)


def test_local_instant_handles_timezone():
    dt = local_instant(date(2026, 1, 15), "07:00", "America/New_York")
    # 07:00 EST = 12:00 UTC (in winter)
    assert dt.tzinfo == UTC


class TestFreeTimeCalculation:
    """Tests for free time slot calculation."""

    @pytest.mark.asyncio
    async def test_no_busy_blocks_returns_full_window(self, free_time_service):
        """With no events, free time should be the entire planning window."""
        profile_id = uuid.uuid4()
        mock_store = free_time_service.store
        mock_store.list = AsyncMock(return_value=[])
        mock_store.get = AsyncMock(return_value={"timezone": "UTC"})

        result = await free_time_service.get_free_time(
            profile_id, None, date(2026, 1, 15), "UTC", "07:00", "22:00"
        )

        assert len(result["free_slots"]) == 1
        assert result["free_slots"][0]["duration_minutes"] == 900  # 15 hours

    @pytest.mark.asyncio
    async def test_calendar_event_creates_busy_block(self, free_time_service):
        """A calendar event should create a busy block and split free time."""
        profile_id = uuid.uuid4()
        event = {
            "id": uuid.uuid4(),
            "title": "Meeting",
            "start_at": datetime(2026, 1, 15, 10, 0, 0, tzinfo=UTC),
            "end_at": datetime(2026, 1, 15, 11, 0, 0, tzinfo=UTC),
            "is_all_day": False,
            "recurrence_rule": {"external_provider": "local"},
        }
        mock_store = free_time_service.store
        mock_store.list = AsyncMock(
            side_effect=[
                [event],  # calendar_events
                [],  # daily_plans
                [],  # focus_sessions
            ]
        )
        mock_store.get = AsyncMock(return_value={"timezone": "UTC"})

        result = await free_time_service.get_free_time(
            profile_id, uuid.uuid4(), date(2026, 1, 15), "UTC", "07:00", "22:00"
        )

        assert len(result["busy_blocks"]) == 1
        assert len(result["free_slots"]) == 2
        durations = [s["duration_minutes"] for s in result["free_slots"]]
        assert 180 in durations  # 07:00-10:00
        assert 660 in durations  # 11:00-22:00

    @pytest.mark.asyncio
    async def test_overlapping_events_merged(self, free_time_service):
        """Overlapping events should be merged into single busy block."""
        profile_id = uuid.uuid4()
        event1 = {
            "id": uuid.uuid4(),
            "title": "Meeting 1",
            "start_at": datetime(2026, 1, 15, 10, 0, 0, tzinfo=UTC),
            "end_at": datetime(2026, 1, 15, 11, 30, 0, tzinfo=UTC),
            "is_all_day": False,
            "recurrence_rule": {},
        }
        event2 = {
            "id": uuid.uuid4(),
            "title": "Meeting 2",
            "start_at": datetime(2026, 1, 15, 11, 0, 0, tzinfo=UTC),
            "end_at": datetime(2026, 1, 15, 12, 0, 0, tzinfo=UTC),
            "is_all_day": False,
            "recurrence_rule": {},
        }
        mock_store = free_time_service.store
        mock_store.list = AsyncMock(
            side_effect=[
                [event1, event2],  # calendar_events
                [],  # daily_plans
                [],  # focus_sessions
            ]
        )
        mock_store.get = AsyncMock(return_value={"timezone": "UTC"})

        result = await free_time_service.get_free_time(
            profile_id, uuid.uuid4(), date(2026, 1, 15), "UTC", "07:00", "22:00"
        )

        # Should be merged into one 2-hour block
        assert len(result["busy_blocks"]) == 1
        busy = result["busy_blocks"][0]
        assert busy["sources"][0]["title"] == "Meeting 1"
        assert busy["sources"][1]["title"] == "Meeting 2"

    @pytest.mark.asyncio
    async def test_min_slot_minutes_filters_small_gaps(self, free_time_service):
        """Gaps smaller than min_slot_minutes should be filtered."""
        profile_id = uuid.uuid4()
        event1 = {
            "id": uuid.uuid4(),
            "title": "Meeting 1",
            "start_at": datetime(2026, 1, 15, 10, 0, 0, tzinfo=UTC),
            "end_at": datetime(2026, 1, 15, 10, 30, 0, tzinfo=UTC),
            "is_all_day": False,
            "recurrence_rule": {},
        }
        event2 = {
            "id": uuid.uuid4(),
            "title": "Meeting 2",
            "start_at": datetime(2026, 1, 15, 10, 40, 0, tzinfo=UTC),  # 10 min gap
            "end_at": datetime(2026, 1, 15, 11, 10, 0, tzinfo=UTC),
            "is_all_day": False,
            "recurrence_rule": {},
        }
        mock_store = free_time_service.store
        # get_busy_blocks makes these list calls:
        # 1. calendar_events
        # 2. daily_plans
        # 3. schedule_blocks (for each plan - 0 if no plans)
        # 4. focus_sessions
        # Total: 3 calls if no plans, 3+N if N plans
        # We call get_free_time twice with no plans = 6 list calls
        mock_store.list = AsyncMock(
            side_effect=[
                # First get_free_time call
                [event1, event2],  # calendar_events
                [],  # daily_plans
                [],  # focus_sessions
                # Second get_free_time call
                [event1, event2],  # calendar_events
                [],  # daily_plans
                [],  # focus_sessions
            ]
        )
        mock_store.get = AsyncMock(return_value={"timezone": "UTC"})

        result = await free_time_service.get_free_time(
            profile_id,
            uuid.uuid4(),
            date(2026, 1, 15),
            "UTC",
            "07:00",
            "22:00",
            min_slot_minutes=15,
        )

        # 10-minute gap should be filtered
        for slot in result["free_slots"]:
            assert slot["duration_minutes"] >= 15

        # With min_slot_minutes=5, it should appear
        result = await free_time_service.get_free_time(
            profile_id, uuid.uuid4(), date(2026, 1, 15), "UTC", "07:00", "22:00", min_slot_minutes=5
        )
        durations = [s["duration_minutes"] for s in result["free_slots"]]
        assert 10 in durations


class TestConflictDetection:
    """Tests for conflict detection."""

    @pytest.mark.asyncio
    async def test_event_event_conflict_detected(self, free_time_service):
        """Overlapping calendar events should be detected as conflicts."""
        profile_id = uuid.uuid4()
        event1 = {
            "id": uuid.uuid4(),
            "title": "Meeting 1",
            "start_at": datetime(2026, 1, 15, 10, 0, 0, tzinfo=UTC),
            "end_at": datetime(2026, 1, 15, 11, 30, 0, tzinfo=UTC),
            "is_all_day": False,
            "recurrence_rule": {},
        }
        event2 = {
            "id": uuid.uuid4(),
            "title": "Meeting 2",
            "start_at": datetime(2026, 1, 15, 11, 0, 0, tzinfo=UTC),
            "end_at": datetime(2026, 1, 15, 12, 0, 0, tzinfo=UTC),
            "is_all_day": False,
            "recurrence_rule": {},
        }
        mock_store = free_time_service.store
        mock_store.list = AsyncMock(
            side_effect=[
                [event1, event2],
                [],
                [],
            ]
        )
        mock_store.get = AsyncMock(return_value={"timezone": "UTC"})

        conflicts = await free_time_service.detect_conflicts(
            profile_id, uuid.uuid4(), date(2026, 1, 15), "UTC", "07:00", "22:00"
        )

        assert len(conflicts) == 1
        assert conflicts[0]["conflict_type"] == "event_event"

    @pytest.mark.asyncio
    async def test_event_task_conflict_detected(self, free_time_service):
        """Calendar event overlapping schedule block should be detected."""
        profile_id = uuid.uuid4()
        event = {
            "id": uuid.uuid4(),
            "title": "Fixed Meeting",
            "start_at": datetime(2026, 1, 15, 10, 0, 0, tzinfo=UTC),
            "end_at": datetime(2026, 1, 15, 11, 0, 0, tzinfo=UTC),
            "is_all_day": False,
            "recurrence_rule": {},
        }
        plan = {"id": uuid.uuid4(), "plan_date": date(2026, 1, 15)}
        block = {
            "id": uuid.uuid4(),
            "daily_plan_id": plan["id"],
            "title": "Deep Work",
            "block_type": "task",
            "start_at": datetime(2026, 1, 15, 10, 30, 0, tzinfo=UTC),
            "end_at": datetime(2026, 1, 15, 12, 0, 0, tzinfo=UTC),
            "is_flexible": True,
            "task_id": uuid.uuid4(),
        }
        mock_store = free_time_service.store
        mock_store.list = AsyncMock(
            side_effect=[
                [event],  # calendar_events
                [plan],  # daily_plans
                [block],  # schedule_blocks
                [],  # focus_sessions
            ]
        )
        mock_store.get = AsyncMock(return_value={"timezone": "UTC"})

        conflicts = await free_time_service.detect_conflicts(
            profile_id, uuid.uuid4(), date(2026, 1, 15), "UTC", "07:00", "22:00"
        )

        event_task = [c for c in conflicts if c["conflict_type"] == "event_task"]
        assert len(event_task) == 1

    @pytest.mark.asyncio
    async def test_task_task_conflict_detected(self, free_time_service):
        """Overlapping schedule blocks should be detected."""
        profile_id = uuid.uuid4()
        plan = {"id": uuid.uuid4(), "plan_date": date(2026, 1, 15)}
        block1 = {
            "id": uuid.uuid4(),
            "daily_plan_id": plan["id"],
            "title": "Task 1",
            "block_type": "task",
            "start_at": datetime(2026, 1, 15, 10, 0, 0, tzinfo=UTC),
            "end_at": datetime(2026, 1, 15, 11, 30, 0, tzinfo=UTC),
            "is_flexible": True,
            "task_id": uuid.uuid4(),
        }
        block2 = {
            "id": uuid.uuid4(),
            "daily_plan_id": plan["id"],
            "title": "Task 2",
            "block_type": "task",
            "start_at": datetime(2026, 1, 15, 11, 0, 0, tzinfo=UTC),
            "end_at": datetime(2026, 1, 15, 12, 0, 0, tzinfo=UTC),
            "is_flexible": True,
            "task_id": uuid.uuid4(),
        }
        mock_store = free_time_service.store
        mock_store.list = AsyncMock(
            side_effect=[
                [],  # calendar_events
                [plan],  # daily_plans
                [block1, block2],  # schedule_blocks
                [],  # focus_sessions
            ]
        )
        mock_store.get = AsyncMock(return_value={"timezone": "UTC"})

        conflicts = await free_time_service.detect_conflicts(
            profile_id, uuid.uuid4(), date(2026, 1, 15), "UTC", "07:00", "22:00"
        )

        task_task = [c for c in conflicts if c["conflict_type"] == "task_task"]
        assert len(task_task) == 1
