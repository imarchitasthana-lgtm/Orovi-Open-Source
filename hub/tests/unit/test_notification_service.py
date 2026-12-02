"""Unit tests for NotificationService."""

import uuid
from datetime import UTC, datetime, timedelta
from unittest.mock import AsyncMock, patch

import pytest

from orovi.application.services.notification_service import NotificationService


@pytest.fixture
def mock_primary_store():
    store = AsyncMock()
    store.insert = AsyncMock(return_value={"id": uuid.uuid4()})
    store.update = AsyncMock(return_value={"id": uuid.uuid4()})
    store.delete = AsyncMock(return_value=True)
    store.get = AsyncMock(return_value=None)
    store.list = AsyncMock(return_value=[])
    return store


@pytest.fixture
def notification_service(mock_primary_store):
    return NotificationService(mock_primary_store)


class TestNotificationCRUD:
    """Tests for basic notification CRUD."""

    @pytest.mark.asyncio
    async def test_create_notification(self, notification_service, mock_primary_store):
        profile_id = uuid.uuid4()
        mock_primary_store.insert = AsyncMock(
            return_value={
                "id": uuid.uuid4(),
                "profile_id": profile_id,
                "type": "deadline",
                "title": "Test",
                "body": "Test body",
                "data": {"key": "value"},
                "is_read": False,
                "channels": ["in_app"],
                "priority": "normal",
                "delivery_status": "pending",
                "created_at": datetime.now(UTC),
            }
        )
        result = await notification_service.create(
            profile_id,
            type_="deadline",
            title="Test",
            body="Test body",
            data={"key": "value"},
        )
        assert result["type"] == "deadline"
        assert result["title"] == "Test"
        assert result["body"] == "Test body"
        assert result["data"] == {"key": "value"}
        assert result["is_read"] is False
        assert result["channels"] == ["in_app"]
        assert result["priority"] == "normal"
        assert result["delivery_status"] == "pending"

    @pytest.mark.asyncio
    async def test_create_notification_with_custom_channels(
        self, notification_service, mock_primary_store
    ):
        profile_id = uuid.uuid4()
        mock_primary_store.insert = AsyncMock(
            return_value={
                "id": uuid.uuid4(),
                "profile_id": profile_id,
                "type": "focus_session_start",
                "title": "Focus",
                "body": "Starting",
                "data": None,
                "is_read": False,
                "channels": ["in_app", "push"],
                "priority": "high",
                "delivery_status": "pending",
                "created_at": datetime.now(UTC),
            }
        )
        result = await notification_service.create(
            profile_id,
            type_="focus_session_start",
            title="Focus",
            body="Starting",
            channels=["in_app", "push"],
            priority="high",
        )
        assert result["channels"] == ["in_app", "push"]
        assert result["priority"] == "high"

    @pytest.mark.asyncio
    async def test_list_for_profile(self, notification_service, mock_primary_store):
        profile_id = uuid.uuid4()
        notif1 = {
            "id": uuid.uuid4(),
            "profile_id": profile_id,
            "type": "deadline",
            "title": "1",
            "body": "b",
            "created_at": datetime.now(UTC).isoformat(),
            "is_read": False,
        }
        notif2 = {
            "id": uuid.uuid4(),
            "profile_id": profile_id,
            "type": "focus",
            "title": "2",
            "body": "b",
            "created_at": (datetime.now(UTC) - timedelta(hours=1)).isoformat(),
            "is_read": True,
        }
        # Mock store.list to return all notifications (no filtering at DB level in mock)
        mock_primary_store.list = AsyncMock(return_value=[notif1, notif2])

        results = await notification_service.list_for_profile(profile_id, limit=10)
        assert len(results) == 2
        # Should be sorted newest first
        assert results[0]["title"] == "1"

    @pytest.mark.asyncio
    async def test_list_unread_only(self, notification_service, mock_primary_store):
        profile_id = uuid.uuid4()
        notif1 = {
            "id": uuid.uuid4(),
            "profile_id": profile_id,
            "type": "deadline",
            "title": "1",
            "body": "b",
            "created_at": datetime.now(UTC).isoformat(),
            "is_read": False,
        }
        notif2 = {
            "id": uuid.uuid4(),
            "profile_id": profile_id,
            "type": "focus",
            "title": "2",
            "body": "b",
            "created_at": datetime.now(UTC).isoformat(),
            "is_read": True,
        }

        # Mock store.list to return only unread when filters include is_read=False
        def list_side_effect(table, filters=None, include_deleted=False):
            if filters and filters.get("is_read") is False:
                return [notif1]
            return [notif1, notif2]

        mock_primary_store.list = AsyncMock(side_effect=list_side_effect)

        results = await notification_service.list_for_profile(profile_id, unread_only=True)
        assert len(results) == 1
        assert results[0]["title"] == "1"

    @pytest.mark.asyncio
    async def test_mark_read(self, notification_service, mock_primary_store):
        profile_id = uuid.uuid4()
        notif_id = uuid.uuid4()
        notif = {"id": notif_id, "profile_id": profile_id, "is_read": False}
        mock_primary_store.get = AsyncMock(return_value=notif)
        mock_primary_store.update = AsyncMock(
            return_value={**notif, "is_read": True, "read_at": datetime.now(UTC).isoformat()}
        )

        result = await notification_service.mark_read(profile_id, notif_id)
        assert result["is_read"] is True
        assert result["read_at"] is not None

    @pytest.mark.asyncio
    async def test_mark_read_wrong_user_returns_none(
        self, notification_service, mock_primary_store
    ):
        profile_id = uuid.uuid4()
        notif_id = uuid.uuid4()
        notif = {"id": notif_id, "profile_id": uuid.uuid4(), "is_read": False}  # Different user
        mock_primary_store.get = AsyncMock(return_value=notif)

        result = await notification_service.mark_read(profile_id, notif_id)
        assert result is None

    @pytest.mark.asyncio
    async def test_delete_notification(self, notification_service, mock_primary_store):
        profile_id = uuid.uuid4()
        notif_id = uuid.uuid4()
        notif = {"id": notif_id, "profile_id": profile_id}
        mock_primary_store.get = AsyncMock(return_value=notif)

        result = await notification_service.delete(profile_id, notif_id)
        assert result is True
        mock_primary_store.delete.assert_called_once()


class TestPreferences:
    """Tests for notification preferences."""

    @pytest.mark.asyncio
    async def test_get_preference_not_found(self, notification_service, mock_primary_store):
        profile_id = uuid.uuid4()
        mock_primary_store.list = AsyncMock(return_value=[])
        result = await notification_service.get_preference(profile_id, "deadline")
        assert result is None

    @pytest.mark.asyncio
    async def test_upsert_preference_creates_new(self, notification_service, mock_primary_store):
        profile_id = uuid.uuid4()
        mock_primary_store.list = AsyncMock(return_value=[])
        mock_primary_store.insert = AsyncMock(
            return_value={
                "id": uuid.uuid4(),
                "profile_id": profile_id,
                "notification_type": "deadline",
                "is_enabled": False,
                "channels": ["email"],
                "quiet_hours": None,
                "batching": None,
                "timing": None,
                "created_at": datetime.now(UTC),
                "updated_at": datetime.now(UTC),
            }
        )

        result = await notification_service.upsert_preference(
            profile_id, "deadline", is_enabled=False, channels=["email"]
        )
        assert result["is_enabled"] is False
        assert result["channels"] == ["email"]

    @pytest.mark.asyncio
    async def test_upsert_preference_updates_existing(
        self, notification_service, mock_primary_store
    ):
        profile_id = uuid.uuid4()
        existing = {
            "id": uuid.uuid4(),
            "profile_id": profile_id,
            "notification_type": "deadline",
            "is_enabled": True,
            "channels": ["in_app"],
        }
        mock_primary_store.list = AsyncMock(return_value=[existing])
        mock_primary_store.update = AsyncMock(
            return_value={**existing, "is_enabled": False, "channels": ["email"]}
        )

        result = await notification_service.upsert_preference(
            profile_id, "deadline", is_enabled=False, channels=["email"]
        )
        assert result["is_enabled"] is False
        assert result["channels"] == ["email"]


class TestQuietHours:
    """Tests for quiet hours logic."""

    def test_quiet_hours_disabled(self, notification_service):
        assert notification_service._is_quiet_hours("UTC", None) is False
        assert notification_service._is_quiet_hours("UTC", {"enabled": False}) is False

    def test_quiet_hours_daytime(self, notification_service):
        # Quiet hours 22:00-07:00, current time 14:00 UTC
        with patch("orovi.application.services.notification_service.datetime") as mock_dt:
            mock_dt.now.return_value = datetime(2026, 1, 15, 14, 0, 0, tzinfo=UTC)
            mock_dt.side_effect = lambda *args, **kw: datetime(*args, **kw)
            quiet_hours = {"enabled": True, "start": "22:00", "end": "07:00", "timezone": "UTC"}
            assert notification_service._is_quiet_hours("UTC", quiet_hours) is False

    def test_quiet_hours_nighttime(self, notification_service):
        # Quiet hours 22:00-07:00, current time 23:00 UTC
        with patch("orovi.application.services.notification_service.datetime") as mock_dt:
            mock_dt.now.return_value = datetime(2026, 1, 15, 23, 0, 0, tzinfo=UTC)
            quiet_hours = {"enabled": True, "start": "22:00", "end": "07:00", "timezone": "UTC"}
            assert notification_service._is_quiet_hours("UTC", quiet_hours) is True

    def test_quiet_hours_overnight_cross_midnight(self, notification_service):
        # Quiet hours 22:00-07:00, current time 03:00 UTC
        with patch("orovi.application.services.notification_service.datetime") as mock_dt:
            mock_dt.now.return_value = datetime(2026, 1, 15, 3, 0, 0, tzinfo=UTC)
            quiet_hours = {"enabled": True, "start": "22:00", "end": "07:00", "timezone": "UTC"}
            assert notification_service._is_quiet_hours("UTC", quiet_hours) is True

    def test_quiet_hours_morning_end(self, notification_service):
        # Quiet hours 22:00-07:00, current time 07:00 UTC (should be false, quiet hours ended)
        with patch("orovi.application.services.notification_service.datetime") as mock_dt:
            mock_dt.now.return_value = datetime(2026, 1, 15, 7, 0, 0, tzinfo=UTC)
            quiet_hours = {"enabled": True, "start": "22:00", "end": "07:00", "timezone": "UTC"}
            assert notification_service._is_quiet_hours("UTC", quiet_hours) is False


class TestBatching:
    """Tests for batching logic."""

    def test_should_batch_disabled(self, notification_service):
        assert notification_service._should_batch(None, "deadline") is False
        assert notification_service._should_batch({"enabled": False}, "deadline") is False

    def test_should_batch_enabled_for_normal(self, notification_service):
        assert notification_service._should_batch({"enabled": True}, "deadline") is True
        assert notification_service._should_batch({"enabled": True}, "weekly_review_due") is True

    def test_should_not_batch_urgent_types(self, notification_service):
        assert notification_service._should_batch({"enabled": True}, "focus_session_start") is False
        assert notification_service._should_batch({"enabled": True}, "focus_session_end") is False
        assert notification_service._should_batch({"enabled": True}, "calendar_conflict") is False

    def test_batch_key_daily(self, notification_service):
        profile_id = uuid.uuid4()
        with patch("orovi.application.services.notification_service.datetime") as mock_dt:
            mock_dt.now.return_value = datetime(2026, 1, 15, 14, 0, 0, tzinfo=UTC)
            key = notification_service._get_batch_key(profile_id, {"frequency": "daily"})
            assert key == f"{profile_id}:daily:2026-01-15"

    def test_batch_key_weekly(self, notification_service):
        profile_id = uuid.uuid4()
        # 2026-01-15 is a Thursday, week starts Monday 2026-01-12
        with patch("orovi.application.services.notification_service.datetime") as mock_dt:
            mock_dt.now.return_value = datetime(2026, 1, 15, 14, 0, 0, tzinfo=UTC)
            key = notification_service._get_batch_key(profile_id, {"frequency": "weekly"})
            assert key == f"{profile_id}:weekly:2026-01-12"


class TestHighLevelNotifications:
    """Tests for high-level notification triggers."""

    @pytest.mark.asyncio
    async def test_notify_daily_plan_ready(self, notification_service):
        profile_id = uuid.uuid4()
        notification_service.get_preference = AsyncMock(
            return_value={
                "is_enabled": True,
                "channels": ["in_app"],
                "quiet_hours": None,
                "batching": None,
            }
        )
        notification_service.create = AsyncMock(return_value={"id": uuid.uuid4()})

        result = await notification_service.notify_daily_plan_ready(
            profile_id, "2026-01-15", "Plan ready"
        )
        assert result is not None
        notification_service.create.assert_called_once()

    @pytest.mark.asyncio
    async def test_notify_focus_session_start(self, notification_service):
        profile_id = uuid.uuid4()
        session_id = uuid.uuid4()
        notification_service.get_preference = AsyncMock(
            return_value={
                "is_enabled": True,
                "channels": ["in_app", "push"],
                "quiet_hours": None,
                "batching": None,
            }
        )
        notification_service.create = AsyncMock(return_value={"id": uuid.uuid4()})

        result = await notification_service.notify_focus_session_start(
            profile_id, session_id, "Deep Work"
        )
        assert result is not None
        # Should be high priority
        call_args = notification_service.create.call_args
        assert call_args.kwargs["priority"] == "high"

    @pytest.mark.asyncio
    async def test_notify_calendar_conflict(self, notification_service):
        profile_id = uuid.uuid4()
        notification_service.get_preference = AsyncMock(
            return_value={
                "is_enabled": True,
                "channels": ["in_app", "push"],
                "quiet_hours": None,
                "batching": None,
            }
        )
        notification_service.create = AsyncMock(return_value={"id": uuid.uuid4()})

        result = await notification_service.notify_calendar_conflict(
            profile_id, "Meeting", "10:00", "Task"
        )
        assert result is not None
        call_args = notification_service.create.call_args
        assert call_args.kwargs["priority"] == "urgent"
        assert "push" in call_args.kwargs["channels"]

    @pytest.mark.asyncio
    async def test_disabled_preference_returns_none(self, notification_service):
        profile_id = uuid.uuid4()
        notification_service.get_preference = AsyncMock(
            return_value={"is_enabled": False, "channels": ["in_app"]}
        )

        result = await notification_service.notify_daily_plan_ready(profile_id, "2026-01-15")
        assert result is None
