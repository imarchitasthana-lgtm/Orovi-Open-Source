"""Capture service for inbox widget."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Any

from orovi.infrastructure.storage.table_store import TableStore


class CaptureService:
    """Capture inbox for widget."""

    def __init__(self, store: TableStore):
        self.store = store

    async def get_inbox(self, household_id: str, limit: int = 50) -> list[Any]:
        """Return unprocessed capture items."""
        try:
            items = await self.store.list(
                "captures", filters={"household_id": household_id, "processed": False}
            )
            # Sort by created_at descending
            items = sorted(items, key=lambda x: x.get("created_at", ""), reverse=True)
            return items[:limit]
        except Exception:
            return []

    async def add_capture(
        self,
        household_id: str,
        type: str,
        preview: str,
        content: str | None = None,
    ) -> dict[str, Any]:
        """Add a new capture item."""
        capture = {
            "id": str(__import__("uuid").uuid4()),
            "household_id": household_id,
            "type": type,
            "preview": preview,
            "content": content,
            "processed": False,
            "created_at": datetime.now(UTC).isoformat(),
        }
        await self.store.insert("captures", capture)
        return capture

    async def mark_processed(self, capture_id: str) -> bool:
        """Mark a capture as processed."""
        try:
            await self.store.update("captures", uuid.UUID(capture_id), {"processed": True})
            return True
        except Exception:
            return False
