"""Auth application service."""

from __future__ import annotations

import uuid
from typing import Any

from orovi.config import Settings
from orovi.infrastructure.security.tokens import (
    get_hub_token_manager,
    get_supabase_verifier,
    revoke_token,
)
from orovi.infrastructure.storage.table_store import TableStore


class AuthService:
    """Handles authentication, profile provisioning, and device registration."""

    def __init__(self, primary_store: TableStore, settings: Settings) -> None:
        self._primary = primary_store
        self._settings = settings
        self._supabase_verifier = get_supabase_verifier(settings)
        self._hub_token_manager = get_hub_token_manager(settings)

    def decode_supabase_token(self, token: str) -> dict[str, Any]:
        return self._supabase_verifier.decode(token)

    async def get_or_create_profile(self, claims: dict[str, Any]) -> dict[str, Any]:
        profile_id = uuid.UUID(claims["sub"])
        profile = await self._primary.get("profiles", profile_id)
        if profile:
            return profile

        email = claims.get("email", "")
        # The legacy household storage key represents this personal workspace.
        household = await self._primary.insert(
            "households",
            {"name": f"{email.split('@')[0] or 'Personal'} Workspace"},
        )
        household_id = uuid.UUID(str(household["id"]))

        profile = await self._primary.insert(
            "profiles",
            {
                "id": profile_id,
                "email": email,
                "display_name": email.split("@")[0] if email else "User",
                "role": "member",
                "household_id": household_id,
            },
        )
        await self._primary.insert(
            "household_members",
            {
                "household_id": household_id,
                "profile_id": profile_id,
                "role": "member",
            },
        )
        return profile

    async def register_device(
        self,
        profile_id: uuid.UUID,
        name: str,
        platform: str,
        *,
        household_id: uuid.UUID | None = None,
    ) -> tuple[dict[str, Any], str]:
        """Register a device and issue a hub JWT carrying device metadata.

        ``household_id`` is taken from the caller (the route handler
        already resolved it during ``get_or_create_profile``) to
        avoid a TOCTOU round-trip back to the primary store.

        Idempotent on ``(profile_id, name, platform)``: a recurring
        ``device-register`` for the same browser instance reuses the
        existing row instead of inserting a duplicate. The lookup
        returns rows sorted by ``created_at`` then ``id`` so the
        chosen ``device_id`` is deterministic across both
        ``LocalTableStore`` and ``SupabaseTableStore`` even if a row
        was hand-inspected or re-imported.
        """

        existing_rows = await self._primary.list(
            "devices",
            filters={
                "profile_id": profile_id,
                "name": name,
                "platform": platform,
                "is_active": True,
            },
        )
        # ``TableStore.list`` does not guarantee an ordering; pick the
        # oldest entry deterministically so reused ``device_id``s are
        # stable for the same browser identity.
        existing_rows_sorted = sorted(
            existing_rows,
            key=lambda row: (
                str(row.get("created_at") or ""),
                str(row.get("id") or ""),
            ),
        )
        if existing_rows_sorted:
            device = existing_rows_sorted[0]
            device_id = uuid.UUID(str(device["id"]))
            hub_token = self._hub_token_manager.create(
                device_id,
                profile_id,
                device_name=name,
                device_platform=platform,
                household_id=household_id,
            )
            return device, hub_token

        device = await self._primary.insert(
            "devices",
            {
                "profile_id": profile_id,
                "name": name,
                "platform": platform,
                "is_active": True,
            },
        )
        # LocalTableStore returns UUIDs as ``uuid.UUID``; SupabaseTableStore
        # round-trips them as strings. ``str()`` handles both shapes.
        device_id = uuid.UUID(str(device["id"]))
        hub_token = self._hub_token_manager.create(
            device_id,
            profile_id,
            device_name=name,
            device_platform=platform,
            household_id=household_id,
        )
        return device, hub_token

    async def revoke_device(self, device_id: uuid.UUID, profile_id: uuid.UUID) -> None:
        """Revoke only the authenticated device; registration never reuses revoked IDs."""
        await self._primary.update(
            "devices", device_id, {"is_active": False}, where={"profile_id": profile_id}
        )

    async def revoke_token(self, token: str) -> None:
        """Revoke a hub token by adding its jti to the blocklist."""
        try:
            payload = self._hub_token_manager.decode(token)
            jti = payload.get("jti")
            exp = payload.get("exp")
            if jti and exp:
                revoke_token(jti, float(exp))
        except Exception:
            # If we can't decode the token, we can't revoke it by jti.
            # The device is still marked inactive in revoke_device.
            pass
