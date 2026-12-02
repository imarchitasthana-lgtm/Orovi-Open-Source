"""FocusService — persistence for completed focus sessions.

The live session timer runs in the browser; the hub is the durable
record of what was actually completed. Rows land in
``focus_sessions`` with queryable columns (status, times, planned /
actual minutes, task link, interruption count) plus a
``session_payload`` JSON snapshot of everything the client recorded
(plan details, distraction captures, completion reflection) so the
history surface can replay the user's own record verbatim.
"""

from __future__ import annotations

import uuid
from typing import Any

from orovi.application.dto.focus_dto import FocusSessionIn
from orovi.infrastructure.storage.table_store import TableStore


class FocusService:
    """Application service for the focus session store."""

    TABLE = "focus_sessions"

    def __init__(self, primary_store: TableStore) -> None:
        self._primary = primary_store

    async def record_completed(
        self,
        profile_id: uuid.UUID,
        data: FocusSessionIn,
    ) -> dict[str, Any]:
        """Persist one completed session for the caller."""

        payload = data.payload
        record: dict[str, Any] = {
            "profile_id": profile_id,
            "status": "completed",
            "started_at": data.started_at,
            "ended_at": data.ended_at,
            "planned_minutes": data.planned_duration_minutes,
            "task_id": data.task_id,
            "ai_triggered": bool(payload.get("ai_triggered", False)),
            "interruption_count": data.interruption_count,
            "session_payload": payload,
        }
        return await self._primary.insert(self.TABLE, record)

    async def list_completed(
        self,
        profile_id: uuid.UUID,
        *,
        limit: int = 50,
    ) -> list[dict[str, Any]]:
        """Return the caller's completed sessions, newest first.

        Rows without a payload snapshot (legacy records predating the
        column) are skipped — there is nothing faithful to replay.
        """

        rows = list(await self._primary.list(self.TABLE, filters={"profile_id": profile_id}))
        completed = [row for row in rows if row.get("status") == "completed"]
        completed.sort(
            key=lambda row: row.get("started_at") or row.get("created_at") or "",
            reverse=True,
        )
        out: list[dict[str, Any]] = []
        for row in completed:
            payload = row.get("session_payload")
            if not isinstance(payload, dict):
                continue
            out.append(
                {
                    "id": str(row["id"]),
                    "recorded_at": row.get("created_at"),
                    "session": payload,
                }
            )
            if len(out) >= limit:
                break
        return out
