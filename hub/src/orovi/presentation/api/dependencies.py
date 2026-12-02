"""FastAPI dependencies for DI and auth."""

from __future__ import annotations

import uuid
from dataclasses import replace
from typing import Annotated, Any, cast

from fastapi import Depends, Header, HTTPException, Request, status

from orovi.application.security.principal import Principal, decode_any_token
from orovi.application.services.auth_service import AuthService
from orovi.di.container import Container
from orovi.infrastructure.security.tokens import TokenError


def get_container(request: Request) -> Container:
    """Return the DI container attached to the app instance."""
    return cast(Container, request.app.state.container)


def _principal_from_header(
    container: Container,
    authorization: str | None,
) -> Principal:
    """Decode the bearer token into a Principal via ``decode_any_token``.

    Raises ``HTTPException`` with a stable, structured detail so the
    envelope handler (see ``responses.py``) emits a consistent error
    shape for every auth failure.
    """

    if authorization is None:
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
    try:
        return decode_any_token(token, settings=container.settings)
    except TokenError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "invalid_token", "message": str(exc)},
        ) from exc


async def get_current_principal(
    container: Annotated[Container, Depends(get_container)],
    authorization: Annotated[str | None, Header(alias="Authorization")] = None,
) -> Principal:
    """FastAPI dependency: return the authenticated principal (user or device).

    Accepts either a Supabase Auth JWT or a hub device JWT. Use this for
    endpoints that should be reachable by both tablet clients (holding a
    hub_token) and web/admin clients (holding a Supabase JWT).
    """

    principal = _principal_from_header(container, authorization)
    if principal.is_device:
        device = (
            await container.primary_store.get("devices", principal.device_id)
            if principal.device_id is not None
            else None
        )
        profile = await container.primary_store.get("profiles", principal.profile_id)
        if (
            device is None
            or device.get("is_active") is not True
            or device.get("deleted_at")
            or str(device.get("profile_id")) != str(principal.profile_id)
            or profile is None
            or profile.get("deleted_at")
        ):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={"code": "invalid_token", "message": "Device session is no longer active"},
            )
    else:
        auth_service = AuthService(container.primary_store, container.settings)
        profile_owner = principal.user_id or principal.profile_id
        profile = await auth_service.get_or_create_profile(
            {**principal.raw_claims, "sub": str(profile_owner)}
        )
    household_id = uuid.UUID(str(profile["household_id"])) if profile.get("household_id") else None
    return replace(
        principal,
        profile_id=uuid.UUID(str(profile["id"])),
        household_id=household_id,
        role=profile.get("role", "member") if principal.is_user else principal.role,
    )


async def get_current_profile(
    container: Annotated[Container, Depends(get_container)],
    authorization: Annotated[str | None, Header(alias="Authorization")] = None,
) -> Principal:
    """Resolve a live profile and household for a user or active device session."""
    return await get_current_principal(container, authorization)


async def get_current_user(
    container: Annotated[Container, Depends(get_container)],
    authorization: Annotated[str | None, Header(alias="Authorization")] = None,
) -> dict[str, Any]:
    """FastAPI dependency: return the authenticated user.

    Only Supabase Auth JWTs are accepted. For device-token endpoint access,
    use ``get_current_principal`` or ``get_current_profile`` instead.

    The returned dict preserves the shape consumed by existing routes
    (an ``id`` UUID and optional ``household_id`` UUID).
    """

    principal = _principal_from_header(container, authorization)
    if not principal.is_user:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "code": "user_token_required",
                "message": "Endpoint requires a Supabase user JWT, not a hub device token",
            },
        )

    # Provision the profile if this is the first time we've seen this Supabase
    # identity on the hub. Real errors (DB down, key collision) propagate
    # upward — they are NOT silently swallowed.
    auth_service = AuthService(container.primary_store, container.settings)
    profile_owner = principal.user_id or principal.profile_id
    claims = {**principal.raw_claims, "sub": str(profile_owner)}
    profile = await auth_service.get_or_create_profile(claims)
    profile_id = uuid.UUID(str(profile["id"]))
    household_id = uuid.UUID(str(profile["household_id"])) if profile.get("household_id") else None

    return {
        "id": profile_id,
        "email": principal.email,
        "display_name": principal.display_name or (principal.email or "").split("@")[0],
        "role": profile.get("role", "member"),
        "household_id": household_id,
    }
