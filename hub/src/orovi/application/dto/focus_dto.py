"""Focus session DTOs — the record-completion + history wire contract.

The client owns the live timer state machine; the hub persists
completed sessions. ``payload`` is the full snapshot the client
recorded (plan, distractions, reflection) so history can replay it
faithfully; the typed fields mirror the queryable ``focus_sessions``
columns so analytics never needs the JSON blob.
"""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class FocusSessionIn(BaseModel):
    """Body for ``POST /api/v1/focus/sessions`` — one completed session."""

    # The full snapshot exactly as the client recorded it.
    payload: dict[str, Any] = Field(
        ...,
        description="Completed-session snapshot (plan, distractions, reflection)",
    )
    started_at: datetime
    ended_at: datetime
    planned_duration_minutes: int = Field(ge=1, le=600)
    actual_duration_minutes: int = Field(ge=0, le=3600)
    task_id: uuid.UUID | None = None
    mode: str = Field(default="deep_work", max_length=20)
    interruption_count: int = Field(default=0, ge=0, le=1000)


class FocusSessionRecordedOut(BaseModel):
    """Envelope data for a persisted session."""

    id: uuid.UUID
    recorded_at: datetime


class FocusSessionOut(BaseModel):
    """One history row: stored metadata + the replayed snapshot."""

    id: uuid.UUID
    recorded_at: datetime
    session: dict[str, Any]
