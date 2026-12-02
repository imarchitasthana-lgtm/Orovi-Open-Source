"""Notification preferences endpoints."""

from typing import Annotated, Any

from fastapi import APIRouter, Depends, Request

from orovi.application.dto.notification_preferences_dto import (
    NotificationPreferenceUpdateIn,
)
from orovi.application.security.principal import Principal
from orovi.application.services.notification_service import NotificationService
from orovi.presentation.api.dependencies import get_current_profile
from orovi.presentation.api.responses import ok

router = APIRouter(prefix="/notifications/preferences", tags=["notification-preferences"])
Auth = Annotated[Principal, Depends(get_current_profile)]


def service(request: Request) -> NotificationService:
    container = request.app.state.container
    return NotificationService(container.primary_store)


@router.get("")
async def list_preferences(request: Request, principal: Auth) -> Any:
    """List all notification preferences for the current profile."""
    prefs = await service(request).list_preferences(principal.profile_id)
    # If no preferences exist, initialize defaults
    if not prefs:
        prefs = await service(request).initialize_default_preferences(principal.profile_id)
    return ok({"preferences": prefs})


@router.get("/{notification_type}")
async def get_preference(notification_type: str, request: Request, principal: Auth) -> Any:
    """Get preference for a specific notification type."""
    pref = await service(request).get_preference(principal.profile_id, notification_type)
    if not pref:
        # Initialize defaults
        await service(request).initialize_default_preferences(principal.profile_id)
        pref = await service(request).get_preference(principal.profile_id, notification_type)
    if not pref:
        from fastapi import HTTPException

        raise HTTPException(404, "Preference not found")
    return ok(pref)


@router.patch("/{notification_type}")
async def update_preference(
    notification_type: str,
    body: NotificationPreferenceUpdateIn,
    request: Request,
    principal: Auth,
) -> Any:
    """Update preference for a specific notification type."""
    pref = await service(request).upsert_preference(
        principal.profile_id,
        notification_type,
        is_enabled=body.is_enabled,
        channels=list(body.channels) if body.channels is not None else None,
        quiet_hours=body.quiet_hours,
        batching=body.batching,
        timing=body.timing,
    )
    return ok(pref)


@router.post("/initialize-defaults")
async def initialize_defaults(request: Request, principal: Auth) -> Any:
    """Initialize default preferences for all notification types."""
    prefs = await service(request).initialize_default_preferences(principal.profile_id)
    return ok({"preferences": prefs})
