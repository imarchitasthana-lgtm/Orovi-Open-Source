"""AISettingsService — read / write the per-profile AI settings row.

The default settings come from the :class:`Settings` instance when
the user has not yet created an ``ai_settings`` row. The service
falls back to those defaults gracefully so the chat endpoint works
on day one.
"""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Any

from orovi.config import Settings
from orovi.infrastructure.storage.table_store import TableStore


class AISettingsService:
    """Per-profile :class:`AISettings` façade."""

    TABLE = "ai_settings"

    def __init__(self, primary_store: TableStore, settings: Settings) -> None:
        self._primary = primary_store
        self._defaults = settings

    async def get_or_default(self, profile_id: uuid.UUID) -> dict[str, Any]:
        """Return the profile's :class:`AISettings` row; if missing,
        return a synthetic defaults dict built from global
        :class:`Settings`.
        """

        rows = list(await self._primary.list(self.TABLE, filters={"profile_id": profile_id}))
        if rows:
            row = dict(rows[0])
            # Preserve every other preference while retiring local model IDs.
            row["active_model"] = self._defaults.ai_default_active_model
            row["fallback_models"] = []
            return row
        return {
            "profile_id": profile_id,
            "active_model": self._defaults.ai_default_active_model,
            "fallback_models": [],
            "temperature": getattr(self._defaults, "ai_default_temperature", 0.7),
            "max_tokens": getattr(self._defaults, "ai_default_max_tokens", 4096),
            "proactive_enabled": True,
            "morning_plan_time": datetime.now(UTC).time(),
        }

    async def update(
        self,
        profile_id: uuid.UUID,
        *,
        active_model: str | None = None,
        temperature: float | None = None,
        max_tokens: int | None = None,
        fallback_models: list[str] | None = None,
        proactive_enabled: bool | None = None,
    ) -> dict[str, Any]:
        """Patch the user's settings row, creating it on first edit."""

        record: dict[str, Any] = {
            k: v
            for k, v in {
                "active_model": active_model,
                "temperature": temperature,
                "max_tokens": max_tokens,
                "fallback_models": fallback_models,
                "proactive_enabled": proactive_enabled,
            }.items()
            if v is not None
        }
        if not record:
            return await self.get_or_default(profile_id)
        record["active_model"] = self._defaults.ai_default_active_model
        record["fallback_models"] = []
        rows = list(await self._primary.list(self.TABLE, filters={"profile_id": profile_id}))
        if rows:
            row_id = uuid.UUID(str(rows[0]["id"]))
            updated = await self._primary.update(self.TABLE, row_id, record)
            if updated is None:
                # Row vanished between fetch and update; create it.
                return await self._primary.insert(
                    self.TABLE, _synthesize_full_row(profile_id, record, self._defaults)
                )
            return updated
        return await self._primary.insert(
            self.TABLE, _synthesize_full_row(profile_id, record, self._defaults)
        )


def _synthesize_full_row(
    profile_id: uuid.UUID, partial: dict[str, Any], settings: Settings
) -> dict[str, Any]:
    """Build a fully-populated ``ai_settings`` row from a partial
    update payload. Defaults match :meth:`AISettingsService.get_or_default`.
    """

    return {
        "profile_id": profile_id,
        "active_model": partial.get("active_model", settings.ai_default_active_model),
        "fallback_models": partial.get("fallback_models", []),
        "temperature": partial.get("temperature", 0.7),
        "max_tokens": partial.get("max_tokens", 4096),
        "proactive_enabled": partial.get("proactive_enabled", True),
        "morning_plan_time": datetime.now(UTC).time(),
    }
