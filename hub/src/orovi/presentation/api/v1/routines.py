"""Flexible Routines API endpoints.

Redesigned from "Habit Tracking" - no streaks, weekly targets, recovery-first.
"""

from __future__ import annotations

import uuid
from datetime import date
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import BaseModel, field_validator

from orovi.application.dto.routine_dto import (
    RoutineCompletionCreate,
    RoutineCreate,
    RoutineListResponse,
    RoutineUpdate,
)
from orovi.application.security.principal import Principal
from orovi.application.services.routine_service import RoutineService
from orovi.presentation.api.dependencies import get_current_profile
from orovi.presentation.api.responses import ok

router = APIRouter(prefix="/routines", tags=["routines"])
Auth = Annotated[Principal, Depends(get_current_profile)]


class WeekStartQuery(BaseModel):
    week_start: date | None = None

    @field_validator("week_start", mode="before")
    @classmethod
    def parse_date(cls, v: Any) -> Any:
        if isinstance(v, str):
            return date.fromisoformat(v)
        return v


@router.post("", status_code=201)
async def create_routine(body: RoutineCreate, request: Request, principal: Auth) -> Any:
    """Create a new flexible routine."""
    try:
        service = RoutineService(request.app.state.container.primary_store)
        routine = await service.create_routine(
            body, principal.profile_id, principal.household_id or principal.profile_id
        )
        return ok(routine)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc


@router.get("")
async def list_routines(
    request: Request,
    principal: Auth,
    status: Annotated[str | None, Query(pattern="^(active|paused|completed|archived)$")] = None,
    include_progress: bool = True,
) -> Any:
    """List all routines for the current profile."""
    service = RoutineService(request.app.state.container.primary_store)
    routines = await service.list_routines(
        principal.profile_id, status=status, include_progress=include_progress
    )
    return ok(RoutineListResponse(routines=routines, total=len(routines)))


@router.get("/suggestions")
async def get_daily_suggestions(
    request: Request,
    principal: Auth,
    target_date: Annotated[
        date | None, Query(description="Date to get suggestions for (default: today)")
    ] = None,
    energy: str = Query("medium", pattern="^(low|medium|high)$"),
) -> Any:
    """Get routine suggestions for daily planner integration."""
    service = RoutineService(request.app.state.container.primary_store)
    target = target_date or date.today()
    suggestions = await service.get_daily_suggestions(principal.profile_id, target, energy)
    return ok(suggestions)


@router.get("/{routine_id}")
async def get_routine(
    routine_id: uuid.UUID, request: Request, principal: Auth, include_progress: bool = True
) -> Any:
    """Get a single routine by ID."""
    service = RoutineService(request.app.state.container.primary_store)
    routine = await service.get_routine(routine_id, principal.profile_id, include_progress)
    if routine is None:
        raise HTTPException(404, "Routine not found")
    return ok(routine)


@router.patch("/{routine_id}")
async def update_routine(
    routine_id: uuid.UUID, body: RoutineUpdate, request: Request, principal: Auth
) -> Any:
    """Update a routine."""
    service = RoutineService(request.app.state.container.primary_store)
    routine = await service.update_routine(routine_id, body, principal.profile_id)
    if routine is None:
        raise HTTPException(404, "Routine not found")
    return ok(routine)


@router.delete("/{routine_id}", status_code=204)
async def delete_routine(routine_id: uuid.UUID, request: Request, principal: Auth) -> None:
    """Archive (soft delete) a routine."""
    service = RoutineService(request.app.state.container.primary_store)
    deleted = await service.delete_routine(routine_id, principal.profile_id)
    if not deleted:
        raise HTTPException(404, "Routine not found")


@router.post("/{routine_id}/complete", status_code=201)
async def complete_routine(
    routine_id: uuid.UUID, body: RoutineCompletionCreate, request: Request, principal: Auth
) -> Any:
    """Record a routine completion. No streaks - just progress."""
    service = RoutineService(request.app.state.container.primary_store)
    completion = await service.complete_routine(routine_id, body, principal.profile_id)
    if completion is None:
        raise HTTPException(404, "Routine not found")
    return ok(completion)


@router.get("/{routine_id}/completions")
async def get_completions(
    routine_id: uuid.UUID,
    request: Request,
    principal: Auth,
    weeks_back: int = Query(8, ge=1, le=52),
) -> Any:
    """Get recent completions for a routine."""
    service = RoutineService(request.app.state.container.primary_store)
    completions = await service.get_completions(routine_id, principal.profile_id, weeks_back)
    return ok(completions)


@router.get("/{routine_id}/progress/weekly")
async def get_weekly_progress(
    routine_id: uuid.UUID,
    request: Request,
    principal: Auth,
    week_start: Annotated[
        date | None, Query(description="Monday of the week (default: current week)")
    ] = None,  # noqa: E501
) -> Any:
    """Get weekly progress for a routine. No streaks - just weekly target tracking."""
    service = RoutineService(request.app.state.container.primary_store)
    progress = await service.get_weekly_progress(routine_id, principal.profile_id, week_start)
    if progress is None:
        raise HTTPException(404, "Routine not found")
    return ok(progress)


@router.get("/{routine_id}/progress/this-week")
async def get_this_week_progress(routine_id: uuid.UUID, request: Request, principal: Auth) -> Any:
    """Get progress for the current week."""
    service = RoutineService(request.app.state.container.primary_store)
    progress = await service.get_this_week_progress(routine_id, principal.profile_id)
    if progress is None:
        raise HTTPException(404, "Routine not found")
    return ok(progress)
