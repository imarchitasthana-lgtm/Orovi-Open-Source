"""Calendar Connections DTOs — the /api/v1/calendar-connections wire contract."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field

CalendarProviderLiteral = Literal["google", "microsoft", "caldav", "ics"]
CalendarConnectionStatusLiteral = Literal[
    "connected", "syncing", "sync_failed", "disconnecting", "disconnected"
]


class CalendarConnectionCreateIn(BaseModel):
    """Body for ``POST /api/v1/calendar-connections`` — start OAuth or configure CalDAV/ICS."""

    provider: CalendarProviderLiteral
    # For CalDAV: { "url": "https://caldav.example.com/", "username": "user", "password": "pass" }
    # For ICS: { "url": "https://example.com/calendar.ics" }
    config: dict[str, Any] | None = None
    display_name: str | None = Field(default=None, max_length=100)
    read_only: bool = False
    external_calendar_ids: list[str] = Field(default_factory=list)

    model_config = {"extra": "forbid"}


class CalendarConnectionUpdateIn(BaseModel):
    """Body for ``PATCH /api/v1/calendar-connections/{id}``."""

    display_name: str | None = Field(default=None, max_length=100)
    sync_enabled: bool | None = None
    read_only: bool | None = None
    external_calendar_ids: list[str] | None = None

    model_config = {"extra": "forbid"}


class CalendarConnectionOut(BaseModel):
    """One calendar connection row."""

    id: uuid.UUID
    provider: str
    display_name: str | None
    sync_enabled: bool
    read_only: bool
    external_calendar_ids: list[str]
    last_synced_at: datetime | None
    status: str
    last_error: str | None
    created_at: datetime | None
    updated_at: datetime | None


class CalendarConnectionStatusOut(BaseModel):
    """Status response for ``GET /api/v1/calendar-connections``."""

    providers: list[dict[str, Any]]
    connections: list[CalendarConnectionOut]


class CalendarSyncResultOut(BaseModel):
    """Result of a sync operation."""

    imported: int
    exported: int = 0
    errors: list[str] = Field(default_factory=list)


class FreeTimeSlotOut(BaseModel):
    """A free time slot in the daily planner."""

    start_at: datetime
    end_at: datetime
    duration_minutes: int


class FreeTimeResponseOut(BaseModel):
    """Response for ``GET /api/v1/calendar/free-time``."""

    date: str
    timezone: str
    planning_start: str
    planning_end: str
    busy_blocks: list[dict[str, Any]]
    free_slots: list[FreeTimeSlotOut]


class CalendarConflictOut(BaseModel):
    """A detected calendar conflict."""

    event_id: uuid.UUID
    event_title: str
    event_start: datetime
    event_end: datetime
    conflicting_block_id: uuid.UUID | None
    conflicting_block_title: str | None
    conflicting_block_start: datetime | None
    conflicting_block_end: datetime | None
    conflict_type: Literal["event_event", "event_task", "task_task"]


class CalendarConflictResponseOut(BaseModel):
    """Response for ``GET /api/v1/calendar/conflicts``."""

    date: str
    conflicts: list[CalendarConflictOut]
