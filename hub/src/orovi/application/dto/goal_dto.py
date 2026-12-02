"""Pydantic DTOs for goal operations.

Mirrors ``web/lib/api/goals.ts``: the wire contract uses ISO-8601
datetime strings for ``target_date``/``completed_at`` and carries
empty related-id arrays (``related_task_ids`` etc.) that the backend
does not yet populate. ``GoalOut`` is the single published shape for
``GET/POST/PATCH /api/v1/goals``.
"""

from __future__ import annotations

import uuid
from datetime import date, datetime
from enum import StrEnum
from typing import Any

from pydantic import BaseModel, Field, field_validator


class GoalArea(StrEnum):
    SCHOOL = "school"
    CAREER = "career"
    BUSINESS = "business"
    PERSONAL_GROWTH = "personal_growth"
    LEARNING = "learning"
    HEALTH = "health"
    CREATIVE = "creative"
    CUSTOM = "custom"


class GoalStatus(StrEnum):
    ACTIVE = "active"
    PAUSED = "paused"
    COMPLETED = "completed"
    ARCHIVED = "archived"


class MilestoneStatus(StrEnum):
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"


class MilestoneCreateIn(BaseModel):
    title: str = Field(..., max_length=200)
    description: str | None = None
    target_date: datetime | None = None
    sort_order: int = 0

    @field_validator("target_date", mode="before")
    @classmethod
    def _coerce_date(cls, value: Any) -> Any:
        # Accept both ISO datetime strings and raw ``date`` objects;
        # the model column stores a ``Date`` so we keep the date part.
        if isinstance(value, str):
            return datetime.fromisoformat(value.replace("Z", "+00:00"))
        return value


class MilestoneOrderIn(BaseModel):
    milestone_ids: list[uuid.UUID]


class MilestoneUpdateIn(BaseModel):
    title: str | None = Field(None, max_length=200)
    description: str | None = None
    target_date: datetime | None = None
    status: MilestoneStatus | None = None
    progress_percent: int | None = Field(None, ge=0, le=100)
    sort_order: int | None = None

    @field_validator("target_date", mode="before")
    @classmethod
    def _coerce_date(cls, value: Any) -> Any:
        if isinstance(value, str):
            return datetime.fromisoformat(value.replace("Z", "+00:00"))
        return value


class GoalCreateIn(BaseModel):
    title: str = Field(..., max_length=200)
    description: str | None = None
    motivation: str | None = None
    area: GoalArea = GoalArea.PERSONAL_GROWTH
    custom_area_label: str | None = Field(None, max_length=100)
    importance: int = Field(3, ge=1, le=5)
    target_date: datetime | None = None
    milestones: list[MilestoneCreateIn] = []

    @field_validator("target_date", mode="before")
    @classmethod
    def _coerce_date(cls, value: Any) -> Any:
        if isinstance(value, str):
            return datetime.fromisoformat(value.replace("Z", "+00:00"))
        return value


class GoalUpdateIn(BaseModel):
    title: str | None = Field(None, max_length=200)
    description: str | None = None
    motivation: str | None = None
    area: GoalArea | None = None
    custom_area_label: str | None = Field(None, max_length=100)
    status: GoalStatus | None = None
    importance: int | None = Field(None, ge=1, le=5)
    target_date: datetime | None = None
    progress_percent: int | None = Field(None, ge=0, le=100)

    @field_validator("target_date", mode="before")
    @classmethod
    def _coerce_date(cls, value: Any) -> Any:
        if isinstance(value, str):
            return datetime.fromisoformat(value.replace("Z", "+00:00"))
        return value


class MilestoneOut(BaseModel):
    id: uuid.UUID
    goal_id: uuid.UUID
    title: str
    description: str | None = None
    target_date: datetime | None = None
    completed_at: datetime | None = None
    status: MilestoneStatus
    sort_order: int
    progress_percent: int
    related_task_ids: list[uuid.UUID] = []


class GoalOut(BaseModel):
    id: uuid.UUID
    owner_id: uuid.UUID
    household_id: uuid.UUID
    title: str
    description: str | None = None
    motivation: str | None = None
    area: GoalArea
    custom_area_label: str | None = None
    status: GoalStatus
    importance: int
    created_at: datetime
    updated_at: datetime
    target_date: datetime | None = None
    completed_at: datetime | None = None
    progress_percent: int
    milestones: list[MilestoneOut] = []
    related_task_ids: list[uuid.UUID] = []
    related_habit_ids: list[uuid.UUID] = []
    related_note_ids: list[uuid.UUID] = []


def serialize_date(value: date | datetime | str | None) -> datetime | None:
    """Map a stored ``Date`` to the wire's ISO datetime (UTC midnight)."""
    if value is None:
        return None
    if isinstance(value, str):
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        return parsed
    if isinstance(value, datetime):
        return value
    return datetime(value.year, value.month, value.day)
