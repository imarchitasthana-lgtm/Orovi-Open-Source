"""Per-profile preferences with optimistic concurrency on the existing settings table."""

from __future__ import annotations

import uuid
from typing import Any

from orovi.infrastructure.storage.table_store import TableStore

PRIVACY_DEFAULTS: dict[str, Any] = {
    "ai_memory_enabled": True,
    "remember_conversations": True,
    "remember_journal_entries": True,
    "remember_reading_activity": True,
    "remember_completed_tasks": True,
    "remember_goals": True,
    "private_conversations_default": False,
    "incognito_sessions_enabled": False,
    "temporary_chat_default": False,
    "privacy_mode": "standard",
}


class PreferenceConflictError(RuntimeError):
    """The document changed repeatedly while a preference was being saved."""


class PreferenceService:
    def __init__(self, store: TableStore) -> None:
        self.store = store

    async def read(self, profile_id: uuid.UUID) -> dict[str, Any]:
        rows = await self.store.list("user_settings", filters={"profile_id": profile_id})
        return dict(rows[0].get("settings") or {}) if rows else {}

    async def patch(self, profile_id: uuid.UUID, patch: dict[str, Any]) -> dict[str, Any]:
        for _ in range(5):
            rows = await self.store.list("user_settings", filters={"profile_id": profile_id})
            if not rows:
                # A stable primary key also makes simultaneous first saves converge.
                try:
                    row = await self.store.insert(
                        "user_settings",
                        {
                            "id": uuid.uuid5(uuid.NAMESPACE_URL, f"orovi:settings:{profile_id}"),
                            "profile_id": profile_id,
                            "settings": patch,
                        },
                    )
                    return dict(row["settings"])
                except Exception:
                    if not await self.store.list(
                        "user_settings", filters={"profile_id": profile_id}
                    ):
                        raise
                    continue
            row = rows[0]
            existing = row.get("settings") or {}
            merged = {**existing, **patch}
            if isinstance(patch.get("privacy"), dict):
                previous_privacy = existing.get("privacy")
                merged["privacy"] = {
                    **(previous_privacy if isinstance(previous_privacy, dict) else {}),
                    **patch["privacy"],
                }
            updated = await self.store.update(
                "user_settings",
                uuid.UUID(str(row["id"])),
                {"settings": merged},
                where={"sync_version": row["sync_version"]},
            )
            if updated is not None:
                return dict(updated["settings"])
        raise PreferenceConflictError("Settings changed on another device. Please retry.")

    async def privacy(self, profile_id: uuid.UUID) -> dict[str, Any]:
        preferences = await self.read(profile_id)
        raw = preferences.get("privacy")
        if "privacy" in preferences and not isinstance(raw, dict):
            return {
                **PRIVACY_DEFAULTS,
                "ai_memory_enabled": False,
                "remember_journal_entries": False,
                "privacy_mode": "memory_disabled",
            }
        raw = raw if isinstance(raw, dict) else {}
        privacy = dict(PRIVACY_DEFAULTS)
        for key, default in PRIVACY_DEFAULTS.items():
            if isinstance(default, bool):
                privacy[key] = raw.get(key, default) is True
        mode = raw.get("privacy_mode", "standard")
        privacy["privacy_mode"] = (
            mode
            if isinstance(mode, str)
            and mode in {"standard", "private", "memory_disabled", "offline"}
            else "memory_disabled"
        )
        return privacy

    async def journal_ai_allowed(self, profile_id: uuid.UUID) -> bool:
        privacy = await self.privacy(profile_id)
        return await self.memory_allowed(profile_id) and privacy["remember_journal_entries"] is True

    async def data_sale_opted_out(self, profile_id: uuid.UUID) -> bool:
        """Missing or malformed choices default to opting out, never to sale consent."""
        preferences = await self.read(profile_id)
        return preferences.get("data_sale_opt_out") is not False

    async def memory_allowed(self, profile_id: uuid.UUID) -> bool:
        preferences = await self.read(profile_id)
        privacy = await self.privacy(profile_id)
        return bool(
            privacy["ai_memory_enabled"]
            and preferences.get("show_memory", True) is True
            and privacy["privacy_mode"] == "standard"
        )
