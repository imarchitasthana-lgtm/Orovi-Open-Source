"""Read-only, owner-scoped workspace recall with explicit field and domain allowlists."""

from __future__ import annotations

import asyncio
import json
import re
import uuid
from typing import Any

from orovi.application.services.preference_service import PreferenceService
from orovi.infrastructure.storage.table_store import TableStore

# Never query credentials, integration tokens, device state or other profiles.
SOURCES = {
    "tasks": ("tasks", "owner_id", ("title", "description", "status", "priority", "deadline")),
    "goals": ("goals", "profile_id", ("title", "description", "status", "progress_percent")),
    "calendar": (
        "calendar_events",
        "created_by_id",
        ("title", "description", "start_at", "end_at"),
    ),
    "reading": ("books", "profile_id", ("title", "author", "current_page", "total_pages")),
    "routines": ("routines", "profile_id", ("title", "description", "status", "category")),
    "habits": ("habits", "profile_id", ("title", "description", "status", "current_streak")),
    "focus": (
        "focus_sessions",
        "profile_id",
        ("status", "started_at", "planned_minutes", "interruption_count"),
    ),
    "health": ("health_entries", "profile_id", ("sleep_hours", "hrv", "readiness", "note")),
    "plans": ("daily_plans", "profile_id", ("plan_date", "summary")),
}
DOCUMENTS = ("notes", "projects", "collections", "reading_content")
FIELDS = ("title", "name", "content", "body", "description", "status")


class WorkspaceContext:
    def __init__(self, store: TableStore) -> None:
        self.store = store

    async def build(self, profile: uuid.UUID, query: str = "") -> str | None:
        preferences = PreferenceService(self.store)
        if not await preferences.memory_allowed(profile):
            return None
        privacy = await preferences.privacy(profile)
        terms = set(re.findall(r"\w{3,}", query.lower()))

        async def source(
            name: str,
            table: str,
            filters: dict[str, Any],
            fields: tuple[str, ...],
            document: bool = False,
        ) -> tuple[str, dict[str, Any]]:
            if (name == "goals" and not privacy["remember_goals"]) or (
                name in {"reading", "reading_content"} and not privacy["remember_reading_activity"]
            ):
                return name, {"status": "excluded"}
            try:
                rows = await asyncio.wait_for(
                    self.store.list_bounded(table, filters=filters, limit=100), timeout=3
                )
                rows = [
                    row
                    for row in rows
                    if not row.get("is_private_note")
                    and (
                        name != "tasks"
                        or privacy["remember_completed_tasks"]
                        or row.get("status") != "completed"
                    )
                ]
                rows.sort(
                    key=lambda row: (
                        sum(term in str(row.get("payload", row)).lower() for term in terms),
                        str(row.get("updated_at", "")),
                    ),
                    reverse=True,
                )
                items = []
                for row in rows[:2]:
                    values = row.get("payload", {}) if document else row
                    items.append(
                        {
                            key: str(values[key])[:100]
                            for key in fields
                            if values.get(key) is not None
                        }
                    )
                return name, {"status": "available", "candidates": len(rows), "sample": items}
            except Exception:
                return name, {"status": "unavailable"}

        results = await asyncio.gather(
            *(
                source(name, table, {owner: profile}, fields)
                for name, (table, owner, fields) in SOURCES.items()
            ),
            *(
                source(kind, "product_records", {"profile_id": profile, "kind": kind}, FIELDS, True)
                for kind in DOCUMENTS
            ),
        )
        return json.dumps(
            {
                "scope": "samples from the 100 most recent rows per source, not a complete export",
                "sources": dict(results),
            },
            ensure_ascii=False,
        )
