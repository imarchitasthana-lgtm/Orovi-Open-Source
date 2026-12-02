"""Authentication endpoints.

The hub exposes exactly the canonical Supabase exchange point:

* ``POST /api/v1/auth/device-register`` — accepts a Supabase Auth
  JWT in the ``Authorization`` header, provisions/updates the
  Orovi profile bound to that JWT's ``sub``, and returns a
  hub-issued device JWT the browser can use against any endpoint
  that opts into ``get_current_principal``.
* ``GET /api/v1/auth/me`` — returns the current principal identity.
  Accepts either a Supabase JWT or a hub device JWT; ``kind`` tells
  the client which one was resolved without leaking either token.

There is intentionally NO username/password endpoint on the hub:
all user identity flows through Supabase Auth so production
identity (email confirmation, password reset, MFA, OAuth) keeps
working for every client. Local development points the same
client at a Supabase project (real or CLI-run) and exercises the
production code path end-to-end.
"""

from __future__ import annotations

from typing import Annotated, Any

from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from pydantic import BaseModel, Field

from orovi.application.services.auth_service import AuthService
from orovi.infrastructure.database.models.all_models import DevicePlatform
from orovi.presentation.api.dependencies import get_current_principal
from orovi.presentation.api.responses import ok

router = APIRouter(prefix="/auth", tags=["auth"])


class DeviceRegisterRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    platform: DevicePlatform = Field(..., description="Device class (see DevicePlatform enum)")
    device_token: str | None = None


def _bearer(authorization: str | None) -> str:
    """Extract the bearer token from an Authorization header."""

    if not authorization:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "missing_token", "message": "Authorization header is required"},
        )
    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={
                "code": "invalid_token",
                "message": "Authorization header must be a Bearer token",
            },
        )
    return token


@router.get("/me")
async def auth_me(
    current_principal: Annotated[Any, Depends(get_current_principal)],
) -> dict[str, Any]:
    """Return the current principal identity.

    Accepts either a Supabase JWT or a hub device JWT. ``kind`` tells
    the client which one was resolved.
    """

    return ok(current_principal.to_public_dict())


@router.post("/device-register", status_code=status.HTTP_201_CREATED)
async def device_register(
    request: Request,
    body: DeviceRegisterRequest,
    authorization: Annotated[str | None, Header(alias="Authorization")] = None,
) -> dict[str, Any]:
    """Exchange a Supabase JWT for a hub-issued device token.

    The Supabase JWT ends here — the long-lived Supabase token never
    needs to be stored on the device. Subsequent calls from the same
    device use the ``hub_token`` against ``/auth/me`` and any other
    endpoint that opts into ``get_current_principal``. When the
    Supabase access token expires (default 1h) the browser refreshes
    it client-side and calls this endpoint again to mint a fresh
    hub-issued token bound to the new device_id.
    """

    token = _bearer(authorization)
    container = request.app.state.container
    auth_service = AuthService(container.primary_store, container.settings)

    try:
        claims = auth_service.decode_supabase_token(token)
    except Exception as exc:  # TokenError or similar
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={
                "code": "invalid_token",
                "message": "Supabase JWT required for device registration",
            },
        ) from exc

    profile = await auth_service.get_or_create_profile(claims)
    household_id = profile.get("household_id")
    device, hub_token = await auth_service.register_device(
        profile_id=profile["id"],
        name=body.name,
        platform=body.platform,
        household_id=household_id,
    )

    return ok(
        {
            "device_id": str(device["id"]),
            "hub_token": hub_token,
        }
    )


@router.post("/logout")
async def logout(
    request: Request,
    principal: Annotated[Any, Depends(get_current_principal)],
    authorization: Annotated[str | None, Header(alias="Authorization")] = None,
) -> dict[str, Any]:
    """Revoke this hub device session. Supabase sessions are revoked with Auth."""
    if principal.is_device:
        container = request.app.state.container
        auth_service = AuthService(container.primary_store, container.settings)
        await auth_service.revoke_device(principal.device_id, principal.profile_id)
        # Also revoke the token by jti so it's immediately rejected
        token = _bearer(authorization) if authorization else None
        if token:
            await auth_service.revoke_token(token)
    return ok({"signed_out": True})
