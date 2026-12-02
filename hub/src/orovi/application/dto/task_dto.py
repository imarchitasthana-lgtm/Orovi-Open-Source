"""Pydantic DTOs for task operations."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any, Literal
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from pydantic import BaseModel, Field, field_validator, model_validator

from orovi.infrastructure.database.models.all_models import TaskType


class SubtaskCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    sort_order: int = 0


class SubtaskUpdate(BaseModel):
    is_completed: bool


class RecurrenceFields(BaseModel):
    recurrence_timezone: str | None = None

    @field_validator("recurrence_timezone")
    @classmethod
    def valid_timezone(cls, value: Any) -> Any:
        if value is not None:
            try:
                ZoneInfo(value)
            except (ZoneInfoNotFoundError, ValueError) as exc:
                raise ValueError("Choose a valid IANA timezone") from exc
        return value


class TaskCreate(RecurrenceFields):
    title: str = Field(..., max_length=200)
    description: str | None = None
    task_type: TaskType
    priority: str = "medium"
    deadline: datetime | None = None
    estimated_minutes: int | None = None
    assigned_to_id: uuid.UUID | None = None
    recurrence_freq: Literal["none", "daily", "weekly", "monthly"] = "none"
    # Optional link to a goal — set when a task is created from a goal
    # workspace so the goal can surface related tasks.
    goal_id: uuid.UUID | None = None
    subtasks: list[SubtaskCreate] = []

    @model_validator(mode="after")
    def recurring_deadline(self) -> Any:
        if self.recurrence_freq != "none" and self.deadline is None:
            raise ValueError("Recurring tasks need a deadline")
        return self


class TaskUpdate(RecurrenceFields):
    title: str | None = Field(None, max_length=200)
    description: str | None = None
    task_type: TaskType | None = None
    priority: str | None = None
    deadline: datetime | None = None
    estimated_minutes: int | None = None
    assigned_to_id: uuid.UUID | None = None
    recurrence_freq: Literal["none", "daily", "weekly", "monthly"] | None = None
    status: str | None = None
    progress_percent: int | None = Field(None, ge=0, le=100)
    goal_id: uuid.UUID | None = None


class SubtaskResponse(BaseModel):
    id: uuid.UUID
    title: str
    is_completed: bool
    sort_order: int


class TaskResponse(BaseModel):
    id: uuid.UUID
    household_id: uuid.UUID
    owner_id: uuid.UUID
    created_by_id: uuid.UUID
    assigned_to_id: uuid.UUID
    title: str
    description: str | None
    task_type: str
    priority: str
    status: str
    deadline: datetime | None
    estimated_minutes: int | None
    progress_percent: int
    recurrence_freq: str
    recurrence_timezone: str = "UTC"
    dependency_ids: list[uuid.UUID] = []
    blocked_by_ids: list[uuid.UUID] = []
    created_at: datetime | None = None
    completed_at: datetime | None
    goal_id: uuid.UUID | None = None
    subtasks: list[SubtaskResponse]
