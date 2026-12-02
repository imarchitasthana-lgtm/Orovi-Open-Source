"""Calendar DTOs — the /api/v1/calendar/events wire contract.

Rows come from the ``calendar_events`` table. ``category`` is one of
the ``EventCategory`` enum values enforced by the table's check
constraint; ``recurrence_freq`` likewise.
"""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field

EventCategoryLiteral = Literal[
    "school",
    "sports",
    "homework",
    "appointment",
    "birthday",
    "family",
    "business",
    "project",
]

RecurrenceFreqLiteral = Literal["none", "daily", "weekly", "monthly"]


class CalendarEventCreateIn(BaseModel):
    """Body for ``POST /api/v1/calendar/events``."""

    title: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    start_at: datetime
    end_at: datetime
    is_all_day: bool = False
    category: EventCategoryLiteral = "project"
    location: str | None = Field(default=None, max_length=500)
    reminder_minutes: list[int] | None = None

    model_config = {"extra": "forbid"}


class CalendarEventUpdateIn(BaseModel):
    """Body for ``PATCH /api/v1/calendar/events/{id}``."""

    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    start_at: datetime | None = None
    end_at: datetime | None = None
    is_all_day: bool | None = None
    category: EventCategoryLiteral | None = None
    location: str | None = Field(default=None, max_length=500)
    reminder_minutes: list[int] | None = None

    model_config = {"extra": "forbid"}


class CalendarEventOut(BaseModel):
    """One calendar event row."""

    id: uuid.UUID
    title: str
    description: str | None
    start_at: datetime
    end_at: datetime
    is_all_day: bool
    category: str
    location: str | None
    reminder_minutes: list[Any] | None
    created_at: datetime | None
    updated_at: datetime | None
