"""Notification endpoints — /api/v1/notifications.

The hub persists the caller's notifications; the web inbox derives
its buckets client-side. See :class:`NotificationService`.
"""

from __future__ import annotations

import uuid
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status

from orovi.application.dto.notification_dto import NotificationCreateIn, NotificationOut
from orovi.application.security.principal import Principal
from orovi.application.services.notification_service import NotificationService
from orovi.presentation.api.dependencies import get_current_profile
from orovi.presentation.api.responses import ok

router = APIRouter(prefix="/notifications", tags=["notifications"])


def _serialize(row: dict[str, Any]) -> dict[str, Any]:
    return NotificationOut.model_validate(row).model_dump(mode="json")


def _not_found() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail={"code": "notification_not_found", "message": "Notification not found"},
    )


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_notification(
    request: Request,
    body: NotificationCreateIn,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    """Create one notification for the caller."""

    container = request.app.state.container
    service = NotificationService(container.primary_store)
    row = await service.create(
        current_principal.profile_id,
        type_=body.type,
        title=body.title,
        body=body.body,
        data=body.data,
    )
    return ok(_serialize(row))


@router.get("")
async def list_notifications(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
    unread_only: Annotated[bool, Query()] = False,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
) -> dict[str, Any]:
    """List the caller's notifications, newest first."""

    container = request.app.state.container
    service = NotificationService(container.primary_store)
    rows = await service.list_for_profile(
        current_principal.profile_id, unread_only=unread_only, limit=limit
    )
    return ok([_serialize(r) for r in rows])


@router.get("/unread-count")
async def unread_count(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    """Count the caller's unread notifications."""

    container = request.app.state.container
    service = NotificationService(container.primary_store)
    count = await service.count_unread(current_principal.profile_id)
    return ok({"count": count})


@router.post("/read-all")
async def mark_all_read(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    """Mark every unread notification read."""

    container = request.app.state.container
    service = NotificationService(container.primary_store)
    updated = await service.mark_all_read(current_principal.profile_id)
    return ok({"updated": updated})


@router.post("/{notification_id}/read")
async def mark_read(
    notification_id: uuid.UUID,
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    """Mark one notification read."""

    container = request.app.state.container
    service = NotificationService(container.primary_store)
    row = await service.mark_read(current_principal.profile_id, notification_id)
    if row is None:
        raise _not_found()
    return ok(_serialize(row))


@router.delete("/{notification_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_notification(
    notification_id: uuid.UUID,
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> None:
    """Delete one notification."""

    container = request.app.state.container
    service = NotificationService(container.primary_store)
    deleted = await service.delete(current_principal.profile_id, notification_id)
    if not deleted:
        raise _not_found()
