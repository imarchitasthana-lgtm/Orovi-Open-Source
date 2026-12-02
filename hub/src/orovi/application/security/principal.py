"""Principal abstraction and unified token decoder.

A ``Principal`` is the *authenticated caller* of a Orovi endpoint.
There are exactly two kinds today:

* ``"user"``  – a Supabase Auth JWT that has been resolved to a
  Orovi ``profiles`` row.
* ``"device"`` – a hub-issued JWT (returned by ``/auth/device-register``)
  that resolves to a ``devices`` row bound to a profile.

The kind is set by ``decode_any_token`` which tries the Supabase
verifier first and falls back to the hub device verifier. Both paths
must succeed; a single token cannot impersonate both kinds.

The Principal is a regular dataclass (not a Pydantic model) so it can
be constructed cheaply inside hot auth paths and reused as a typed
``Depends`` argument across the API layer.

``raw_claims`` is a *read-only* view of the verified JWT payload. It
is a ``Mapping`` so downstream code cannot mutate the frozen object
behind the Principal's back; if you need a different shape, copy via
``dict(principal.raw_claims)``.
"""

from __future__ import annotations

import uuid
from collections.abc import Mapping
from dataclasses import dataclass, field
from typing import Any, Literal

from orovi.config import Settings
from orovi.infrastructure.security.tokens import (
    HubTokenManager,
    SupabaseTokenVerifier,
    TokenError,
    supabase_jwks_url,
)

PrincipalKind = Literal["user", "device"]


@dataclass(frozen=True)
class Principal:
    """Authenticated caller.

    Exactly one of ``device_id`` / ``device_name`` / ``device_platform``
    and ``email`` / ``role`` / ``display_name`` is populated, depending
    on ``kind``.
    """

    kind: PrincipalKind
    profile_id: uuid.UUID
    household_id: uuid.UUID | None
    raw_claims: Mapping[str, Any] = field(default_factory=dict)

    # User-only fields (kind == "user")
    user_id: uuid.UUID | None = None
    email: str | None = None
    role: str | None = None
    display_name: str | None = None

    # Device-only fields (kind == "device")
    device_id: uuid.UUID | None = None
    device_name: str | None = None
    device_platform: str | None = None

    @property
    def is_user(self) -> bool:
        return self.kind == "user"

    @property
    def is_device(self) -> bool:
        return self.kind == "device"

    def to_public_dict(self) -> dict[str, Any]:
        """Return the principal in a stable, JSON-friendly shape.

        Sensitive raw claims are NOT included; only the public identity
        is exposed. Used by ``/auth/me``.
        """

        payload: dict[str, Any] = {
            "kind": self.kind,
            "profile_id": str(self.profile_id) if self.profile_id else None,
            "household_id": str(self.household_id) if self.household_id else None,
        }
        if self.is_user:
            payload.update(
                {
                    "user_id": str(self.user_id) if self.user_id else None,
                    "email": self.email,
                    "role": self.role,
                    "display_name": self.display_name,
                }
            )
        else:
            payload.update(
                {
                    "device_id": str(self.device_id) if self.device_id else None,
                    "device_name": self.device_name,
                    "device_platform": self.device_platform,
                }
            )
        return payload


def _build_supabase_verifier(settings: Settings) -> SupabaseTokenVerifier:
    return SupabaseTokenVerifier(
        settings.supabase_jwt_secret,
        settings.supabase_jwt_audience,
        jwks_url=supabase_jwks_url(settings),
    )


def _build_hub_manager(settings: Settings) -> HubTokenManager:
    secret = settings.hub_jwt_secret or settings.supabase_jwt_secret
    return HubTokenManager(secret)


def decode_any_token(token: str, *, settings: Settings) -> Principal:
    """Decode a JWT into a ``Principal``.

    Order of resolution:

    1. Supabase Auth JWT (``aud`` matches ``supabase_jwt_audience``).
    2. Hub device JWT (``aud`` == ``hub-device``).

    Raises ``TokenError`` if neither path succeeds.
    """

    supabase_claims: dict[str, Any] | None = None
    try:
        verifier = _build_supabase_verifier(settings)
        supabase_claims = verifier.decode(token)
    except TokenError:
        supabase_claims = None

    if supabase_claims is not None:
        sub = supabase_claims.get("sub")
        if not sub:
            raise TokenError("Supabase token missing 'sub' claim")
        profile_id = uuid.UUID(str(sub))
        household_claim = supabase_claims.get("household_id")
        household_id = uuid.UUID(str(household_claim)) if household_claim else None
        return Principal(
            kind="user",
            profile_id=profile_id,
            household_id=household_id,
            raw_claims=supabase_claims,
            user_id=profile_id,
            email=supabase_claims.get("email"),
            role=supabase_claims.get("role"),
            display_name=supabase_claims.get("display_name"),
        )

    hub_claims: dict[str, Any] | None = None
    try:
        manager = _build_hub_manager(settings)
        hub_claims = manager.decode(token)
    except TokenError:
        hub_claims = None

    if hub_claims is not None:
        device_id_raw = hub_claims.get("device_id")
        profile_id_raw = hub_claims.get("sub")
        if not device_id_raw or not profile_id_raw:
            raise TokenError("Hub token missing device_id or sub claim")
        device_id = uuid.UUID(str(device_id_raw))
        profile_id = uuid.UUID(str(profile_id_raw))
        household_claim = hub_claims.get("household_id")
        household_id = uuid.UUID(str(household_claim)) if household_claim else None
        return Principal(
            kind="device",
            profile_id=profile_id,
            household_id=household_id,
            raw_claims=hub_claims,
            device_id=device_id,
            device_name=hub_claims.get("device_name"),
            device_platform=hub_claims.get("device_platform"),
        )

    raise TokenError("Token is neither a valid Supabase nor a valid hub JWT")
