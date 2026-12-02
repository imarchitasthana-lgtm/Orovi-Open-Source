"""Notification DTOs — the /api/v1/notifications wire contract.

Rows come from the ``notifications`` table; ``type`` must be one of
the ``NotificationType`` enum values enforced by the table's check
constraint, so the DTO validates it up front and the service never
writes a row the database would reject.
"""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field

NotificationTypeLiteral = Literal[
    "homework",
    "reading",
    "sports",
    "appointment",
    "distraction",
    "long_session",
    "deadline",
    "milestone",
    "focus",
    "system",
    "daily_plan_ready",
    "focus_session_start",
    "focus_session_end",
    "weekly_review_due",
    "goal_milestone",
    "routine_reminder",
    "calendar_conflict",
]


class NotificationCreateIn(BaseModel):
    """Body for ``POST /api/v1/notifications`` — one notification."""

    type: NotificationTypeLiteral
    title: str = Field(min_length=1, max_length=200)
    body: str = Field(min_length=1, max_length=2000)
    data: dict[str, Any] | None = None


class NotificationOut(BaseModel):
    """One notification row."""

    id: uuid.UUID
    type: str
    title: str
    body: str
    data: dict[str, Any] | None
    is_read: bool
    read_at: datetime | None
    channels: list[str]
    scheduled_at: datetime | None
    priority: str
    sent_at: datetime | None
    delivery_status: str
    created_at: datetime | None
