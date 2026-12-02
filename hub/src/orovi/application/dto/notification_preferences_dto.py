"""Notification Preferences DTOs — the /api/v1/notifications/preferences wire contract."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field

from orovi.application.dto.notification_dto import NotificationTypeLiteral

NotificationChannelLiteral = Literal["in_app", "email", "push", "webhook"]


class NotificationPreferenceUpdateIn(BaseModel):
    """Body for ``PATCH /api/v1/notifications/preferences/{type}``."""

    is_enabled: bool | None = None
    channels: list[NotificationChannelLiteral] | None = None
    quiet_hours: dict[str, Any] | None = None
    batching: dict[str, Any] | None = None
    timing: dict[str, Any] | None = None

    model_config = {"extra": "forbid"}


class NotificationPreferenceOut(BaseModel):
    """One notification preference row."""

    id: uuid.UUID
    notification_type: str
    is_enabled: bool
    channels: list[str]
    quiet_hours: dict[str, Any] | None
    batching: dict[str, Any] | None
    timing: dict[str, Any] | None
    created_at: datetime | None
    updated_at: datetime | None


class NotificationPreferencesResponseOut(BaseModel):
    """Response for ``GET /api/v1/notifications/preferences``."""

    preferences: list[NotificationPreferenceOut]


class NotificationCreateInternalIn(BaseModel):
    """Internal notification creation (used by services, not direct API)."""

    profile_id: uuid.UUID
    type: NotificationTypeLiteral
    title: str = Field(min_length=1, max_length=200)
    body: str = Field(min_length=1, max_length=2000)
    data: dict[str, Any] | None = None
    # Override channels for this specific notification
    channels: list[NotificationChannelLiteral] | None = None
    # Scheduled delivery time (for batched/delayed notifications)
    scheduled_at: datetime | None = None
    # Priority for delivery ordering
    priority: Literal["low", "normal", "high", "urgent"] = "normal"
