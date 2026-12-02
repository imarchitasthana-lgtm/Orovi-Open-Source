"""Pydantic DTOs for Flexible Routines operations."""

from __future__ import annotations

import uuid
from datetime import time
from typing import Any, Literal
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from pydantic import BaseModel, Field, field_validator


class RoutineSchedule(BaseModel):
    """Flexible weekly schedule - no fixed days required."""

    target_per_week: int = Field(..., ge=1, le=7, description="How many times per week (1-7)")
    preferred_days: list[int] | None = Field(
        default=None,
        description="Optional preferred days (0=Mon...6=Sun). If None, any days count.",
        max_length=7,
    )
    energy_level: Literal["low", "medium", "high", "any"] = Field(
        default="any", description="Energy level needed for this routine"
    )
    min_duration_minutes: int = Field(
        default=2, ge=1, le=120, description="Minimum time to count (ADHD-friendly: just 2 min)"
    )


class ReminderSettings(BaseModel):
    """Gentle, optional reminders - user controlled."""

    enabled: bool = False
    time: str | None = None  # HH:MM format
    timezone: str = "UTC"
    days_before: int = Field(
        default=0, ge=0, le=6, description="Remind N days before week ends if behind target"
    )
    gentle_nudge: bool = Field(default=True, description="Soft language, no push by default")

    @field_validator("time", mode="before")
    @classmethod
    def validate_time_format(cls, v: Any) -> Any:
        if v is None:
            return None
        if isinstance(v, time):
            return v.strftime("%H:%M")
        if isinstance(v, str):
            # Validate format HH:MM
            try:
                parts = v.split(":")
                if len(parts) == 2:
                    hour, minute = int(parts[0]), int(parts[1])
                    if 0 <= hour <= 23 and 0 <= minute <= 59:
                        return v
            except (ValueError, IndexError):
                pass
        raise ValueError("Time must be in HH:MM format")


class RoutineCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=120)
    description: str | None = Field(None, max_length=500)
    category: Literal[
        "health", "learning", "productivity", "creative", "mindfulness", "social", "custom"
    ] = "custom"
    schedule: RoutineSchedule
    reminders: ReminderSettings = Field(default_factory=ReminderSettings)
    body_doubling_enabled: bool = Field(
        default=False, description="ADHD: show body doubling option"
    )
    linked_goal_id: uuid.UUID | None = None
    tags: list[str] = Field(default_factory=list, max_length=10)

    @field_validator("reminders", mode="before")
    @classmethod
    def validate_reminders_timezone(cls, v: Any) -> Any:
        if isinstance(v, dict) and v.get("timezone"):
            try:
                ZoneInfo(str(v["timezone"]))
            except (ZoneInfoNotFoundError, ValueError) as exc:
                raise ValueError("Use a valid IANA timezone") from exc
        return v


class RoutineUpdate(BaseModel):
    title: str | None = Field(None, min_length=1, max_length=120)
    description: str | None = Field(None, max_length=500)
    category: (
        Literal["health", "learning", "productivity", "creative", "mindfulness", "social", "custom"]
        | None
    ) = None
    schedule: RoutineSchedule | None = None
    reminders: ReminderSettings | None = None
    body_doubling_enabled: bool | None = None
    linked_goal_id: uuid.UUID | None = None
    status: Literal["active", "paused", "completed", "archived"] | None = None
    tags: list[str] | None = Field(None, max_length=10)


class RoutineCompletionCreate(BaseModel):
    """Record a completion - no streak pressure, just progress."""

    duration_minutes: int = Field(..., ge=1, le=480)
    energy_level: Literal["low", "medium", "high"] = "medium"
    mood: int | None = Field(None, ge=1, le=5)
    note: str | None = Field(None, max_length=500)
    body_doubled: bool = False
    completed_at: str | None = None  # ISO datetime, defaults to now


class RoutineCompletionResponse(BaseModel):
    id: uuid.UUID
    routine_id: uuid.UUID
    profile_id: uuid.UUID
    completion_date: str  # YYYY-MM-DD
    completed_at: str
    duration_minutes: int
    energy_level: str
    mood: int | None
    note: str | None
    body_doubled: bool


class WeeklyProgress(BaseModel):
    """Weekly progress view - no streaks, just weekly target tracking."""

    week_start: str  # Monday date YYYY-MM-DD
    week_end: str  # Sunday date YYYY-MM-DD
    target: int
    completed: int
    completions: list[RoutineCompletionResponse]
    is_on_track: bool  # completed >= target


class RoutineResponse(BaseModel):
    id: uuid.UUID
    profile_id: uuid.UUID
    household_id: uuid.UUID
    created_by_id: uuid.UUID
    title: str
    description: str | None
    category: str
    schedule: RoutineSchedule
    reminders: ReminderSettings
    body_doubling_enabled: bool
    linked_goal_id: uuid.UUID | None
    status: str
    tags: list[str]
    created_at: str
    updated_at: str
    # Computed fields (not stored)
    this_week_progress: WeeklyProgress | None = None
    last_7_days_completions: int = 0


class RoutineListResponse(BaseModel):
    routines: list[RoutineResponse]
    total: int


class RoutineSuggestion(BaseModel):
    """Lightweight routine suggestion for daily planner integration."""

    routine_id: uuid.UUID
    title: str
    category: str
    energy_level: str
    min_duration_minutes: int
    reason: str  # Why suggested today (e.g., "Behind on weekly target", "High energy morning")
    body_doubling_available: bool


class DailyPlanRoutineSuggestions(BaseModel):
    """Response for daily planner integration."""

    date: str
    suggestions: list[RoutineSuggestion]
    total_active_routines: int
    routines_behind_target: int
