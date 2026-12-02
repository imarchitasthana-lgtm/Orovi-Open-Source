"""Calendar event endpoints — /api/v1/calendar/events.

The hub persists the household's calendar events; the web calendar
derives its day buckets and intelligence client-side. See
:class:`CalendarService`.
"""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status

from orovi.application.dto.calendar_dto import (
    CalendarEventCreateIn,
    CalendarEventOut,
    CalendarEventUpdateIn,
)
from orovi.application.security.principal import Principal
from orovi.application.services.calendar_service import CalendarService
from orovi.presentation.api.dependencies import get_current_profile
from orovi.presentation.api.responses import ok

router = APIRouter(prefix="/calendar", tags=["calendar"])


def _serialize(row: dict[str, Any]) -> dict[str, Any]:
    return {
        **CalendarEventOut.model_validate(row).model_dump(mode="json"),
        "source": (row.get("recurrence_rule") or {}).get("external_provider", "local"),
    }


def _not_found() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail={"code": "event_not_found", "message": "Event not found"},
    )


def _household_or_403(principal: Principal) -> uuid.UUID:
    if principal.household_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": "household_required", "message": "No household bound to this account"},
        )
    return principal.household_id


@router.post("/events", status_code=status.HTTP_201_CREATED)
async def create_event(
    request: Request,
    body: CalendarEventCreateIn,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    """Create one event in the caller's household."""

    if body.end_at <= body.start_at:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={"code": "validation_error", "message": "end_at must be after start_at"},
        )
    container = request.app.state.container
    service = CalendarService(container.primary_store)
    row = await service.create(
        household_id=_household_or_403(current_principal),
        created_by_id=current_principal.profile_id,
        data=body,
    )
    return ok(_serialize(row))


@router.get("/events")
async def list_events(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
    from_at: Annotated[datetime | None, Query()] = None,
    to_at: Annotated[datetime | None, Query()] = None,
    limit: Annotated[int, Query(ge=1, le=500)] = 200,
) -> dict[str, Any]:
    """List the household's events, earliest first, in a start window."""

    container = request.app.state.container
    service = CalendarService(container.primary_store)
    rows = await service.list_for_household(
        _household_or_403(current_principal),
        profile_id=current_principal.profile_id,
        from_at=from_at.isoformat() if from_at else None,
        to_at=to_at.isoformat() if to_at else None,
        limit=limit,
    )
    return ok([_serialize(r) for r in rows])


@router.get("/events/{event_id}")
async def get_event(
    event_id: uuid.UUID,
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    """Fetch one event, scoped to the household."""

    container = request.app.state.container
    service = CalendarService(container.primary_store)
    row = await service.get(
        event_id, _household_or_403(current_principal), current_principal.profile_id
    )
    if row is None:
        raise _not_found()
    return ok(_serialize(row))


@router.patch("/events/{event_id}")
async def update_event(
    event_id: uuid.UUID,
    request: Request,
    body: CalendarEventUpdateIn,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    """Patch one event; scoped to the household."""

    container = request.app.state.container
    service = CalendarService(container.primary_store)
    row = await service.update(
        event_id, _household_or_403(current_principal), body, current_principal.profile_id
    )
    if row is None:
        raise _not_found()
    return ok(_serialize(row))


@router.delete("/events/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_event(
    event_id: uuid.UUID,
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> None:
    """Delete one event; scoped to the household."""

    container = request.app.state.container
    service = CalendarService(container.primary_store)
    deleted = await service.delete(
        event_id, _household_or_403(current_principal), current_principal.profile_id
    )
    if not deleted:
        raise _not_found()
