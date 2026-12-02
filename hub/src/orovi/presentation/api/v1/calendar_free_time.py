"""Free time calculator and conflict detection endpoints."""

from datetime import date
from typing import Annotated, Any

from fastapi import APIRouter, Depends, Query, Request
from pydantic import BaseModel

from orovi.application.security.principal import Principal
from orovi.application.services.free_time_service import FreeTimeService
from orovi.presentation.api.dependencies import get_current_profile
from orovi.presentation.api.responses import ok

router = APIRouter(prefix="/calendar", tags=["calendar-free-time"])
Auth = Annotated[Principal, Depends(get_current_profile)]


def service(request: Request) -> FreeTimeService:
    container = request.app.state.container
    return FreeTimeService(container.primary_store)


class FreeTimeQuery(BaseModel):
    date: date
    timezone: str = "America/New_York"
    planning_start: str = "07:00"
    planning_end: str = "22:00"
    min_slot_minutes: int = 15


@router.get("/free-time")
async def get_free_time(
    request: Request,
    principal: Auth,
    date: Annotated[date, Query()],
    timezone: Annotated[str, Query()] = "America/New_York",
    planning_start: Annotated[str, Query()] = "07:00",
    planning_end: Annotated[str, Query()] = "22:00",
    min_slot_minutes: Annotated[int, Query(ge=5, le=120)] = 15,
) -> Any:
    """Get free time slots for a given day, accounting for calendar events and schedule blocks."""
    result = await service(request).get_free_time(
        principal.profile_id,
        principal.household_id,
        date,
        timezone,
        planning_start,
        planning_end,
        min_slot_minutes,
    )
    return ok(result)


@router.get("/conflicts")
async def get_conflicts(
    request: Request,
    principal: Auth,
    date: Annotated[date, Query()],
    timezone: Annotated[str, Query()] = "America/New_York",
    planning_start: Annotated[str, Query()] = "07:00",
    planning_end: Annotated[str, Query()] = "22:00",
) -> Any:
    """Detect calendar conflicts for a given day."""
    conflicts = await service(request).detect_conflicts(
        principal.profile_id,
        principal.household_id,
        date,
        timezone,
        planning_start,
        planning_end,
    )
    return ok({"date": date.isoformat(), "conflicts": conflicts})
