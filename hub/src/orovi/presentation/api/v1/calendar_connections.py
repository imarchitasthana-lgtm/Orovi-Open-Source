"""Account-owned external calendar connections (Google, Microsoft, CalDAV, ICS)."""

import uuid
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import RedirectResponse
from pydantic import BaseModel

from orovi.application.dto.calendar_connections_dto import (
    CalendarConnectionUpdateIn,
)
from orovi.application.security.principal import Principal
from orovi.application.services.calendar_connections import CalendarConnections
from orovi.presentation.api.dependencies import get_current_profile
from orovi.presentation.api.responses import ok

router = APIRouter(prefix="/calendar-connections", tags=["calendar-connections"])
Auth = Annotated[Principal, Depends(get_current_profile)]
Provider = Literal["google", "microsoft", "caldav", "ics"]


def service(request: Request) -> CalendarConnections:
    container = request.app.state.container
    return CalendarConnections(container.primary_store, container.settings, container.http_client)


class StartIn(BaseModel):
    provider: Provider
    config: dict[str, Any] | None = None
    display_name: str | None = None
    read_only: bool = False
    external_calendar_ids: list[str] = []


@router.get("")
async def status(request: Request, principal: Auth) -> Any:
    return ok(await service(request).status(principal.profile_id))


@router.post("/connect")
async def connect(body: StartIn, request: Request, principal: Auth) -> Any:
    return ok(
        await service(request).create_connection(
            principal.profile_id,
            principal.household_id or principal.profile_id,
            body.provider,
            body.config,
            body.display_name,
            body.read_only,
            body.external_calendar_ids,
        )
    )


@router.get("/callback/{provider}")
async def callback(
    provider: Provider, request: Request, state: str = "", code: str = "", error: str | None = None
) -> Any:
    connection = service(request)
    if provider in ("google", "microsoft") and not connection.ready(provider):
        raise HTTPException(503, "Calendar connections are not configured.")
    if error or not code:
        return RedirectResponse(
            connection.settings.calendar_public_url.rstrip("/")
            + "/calendar/connections?result=cancelled",
            status_code=303,
        )
    await connection.callback(provider, state, code)
    return RedirectResponse(
        connection.settings.calendar_public_url.rstrip("/")
        + "/calendar/connections?result=connected",
        status_code=303,
    )


@router.get("/{identity}")
async def get_connection(identity: uuid.UUID, request: Request, principal: Auth) -> Any:
    return ok(await service(request).get_connection(principal.profile_id, identity))


@router.patch("/{identity}")
async def update_connection(
    identity: uuid.UUID,
    body: CalendarConnectionUpdateIn,
    request: Request,
    principal: Auth,
) -> Any:
    return ok(
        await service(request).update_connection(
            principal.profile_id,
            identity,
            body.display_name,
            body.sync_enabled,
            body.read_only,
            body.external_calendar_ids,
        )
    )


@router.post("/{identity}/sync")
async def sync(identity: uuid.UUID, request: Request, principal: Auth) -> Any:
    return ok(await service(request).sync(principal.profile_id, identity))


@router.post("/{identity}/write-focus-session")
async def write_focus_session(
    identity: uuid.UUID,
    request: Request,
    principal: Auth,
    title: str,
    start_at: str,
    end_at: str,
    description: str | None = None,
) -> Any:
    """Write a focus session as a calendar event to the external calendar (two-way sync)."""
    from datetime import datetime

    result = await service(request).write_focus_session(
        principal.profile_id,
        identity,
        title,
        datetime.fromisoformat(start_at.replace("Z", "+00:00")),
        datetime.fromisoformat(end_at.replace("Z", "+00:00")),
        description,
    )
    return ok(result)


@router.delete("/{identity}")
async def disconnect(identity: uuid.UUID, request: Request, principal: Auth) -> Any:
    await service(request).disconnect(principal.profile_id, identity)
    return ok({"disconnected": True})
