"""Profile-scoped product documents and conditional updates."""

from __future__ import annotations

import builtins
import uuid
from datetime import UTC, datetime, timedelta
from typing import Any, Literal

from orovi.infrastructure.storage.table_store import TableStore

# Evidence kinds for achievement-motivated users
EvidenceKind = Literal[
    "task_completion",  # Auto-captured when task completed
    "metric",  # Numerical progress (e.g., "wrote 500 words")
    "artifact",  # File/link evidence (e.g., GitHub PR, design file)
    "reflection",  # Text reflection/journal entry
    "milestone",  # Milestone completion
    "habit_streak",  # Habit streak milestone
]


class RecordService:
    def __init__(self, store: TableStore):
        self.store = store

    @staticmethod
    def serialize(row: dict[str, Any]) -> dict[str, Any]:
        return {
            **row["payload"],
            "id": str(row["id"]),
            "owner_id": str(row["profile_id"]),
            "profile_id": str(row["profile_id"]),
            "created_at": str(row["created_at"]),
            "updated_at": str(row["updated_at"]),
            "revision": row["sync_version"],
        }

    async def list(self, profile: uuid.UUID, kind: str) -> builtins.list[dict[str, Any]]:
        return [
            self.serialize(dict(row))
            for row in await self.store.list(
                "product_records", filters={"profile_id": profile, "kind": kind}
            )
        ]

    async def get(
        self, profile: uuid.UUID, kind: str, identity: uuid.UUID
    ) -> dict[str, Any] | None:
        row = await self.store.get("product_records", identity)
        if row is None or str(row["profile_id"]) != str(profile) or row["kind"] != kind:
            return None
        return dict(row)

    async def create(
        self,
        profile: uuid.UUID,
        kind: str,
        payload: dict[str, Any],
        identity: uuid.UUID | None = None,
    ) -> dict[str, Any]:
        row = await self.store.insert(
            "product_records",
            {
                "id": identity or uuid.uuid4(),
                "profile_id": profile,
                "kind": kind,
                "payload": payload,
            },
        )
        return self.serialize(row)

    async def update(
        self, row: dict[str, Any], payload: dict[str, Any], revision: int
    ) -> dict[str, Any] | None:
        updated = await self.store.update(
            "product_records",
            uuid.UUID(str(row["id"])),
            {"payload": {**row["payload"], **payload}, "updated_at": datetime.now(UTC)},
            where={"profile_id": row["profile_id"], "sync_version": revision},
        )
        return self.serialize(updated) if updated else None

    # Evidence-specific methods
    async def create_evidence(
        self,
        profile: uuid.UUID,
        kind: EvidenceKind,
        payload: dict[str, Any],
        goal_id: uuid.UUID | None = None,
        task_id: uuid.UUID | None = None,
    ) -> dict[str, Any]:
        """Create evidence linked to a goal and/or task."""
        evidence_payload = {
            **payload,
            "evidence_kind": kind,
            "goal_id": str(goal_id) if goal_id else None,
            "task_id": str(task_id) if task_id else None,
            "captured_at": datetime.now(UTC).isoformat(),
        }
        return await self.create(profile, "evidence", evidence_payload)

    async def get_evidence_for_goal(
        self, profile: uuid.UUID, goal_id: uuid.UUID
    ) -> builtins.list[dict[str, Any]]:
        """Get all evidence linked to a specific goal."""
        all_evidence = await self.store.list(
            "product_records", filters={"profile_id": profile, "kind": "evidence"}
        )
        return [
            self.serialize(dict(row))
            for row in all_evidence
            if row["payload"].get("goal_id") == str(goal_id)
        ]

    async def get_evidence_summary(
        self,
        profile: uuid.UUID,
        period: Literal["week", "month", "quarter"] = "week",
    ) -> dict[str, Any]:
        """Get evidence summary for weekly/monthly review."""
        all_evidence = await self.store.list(
            "product_records", filters={"profile_id": profile, "kind": "evidence"}
        )

        # Filter by period
        now = datetime.now(UTC)
        if period == "week":
            cutoff = now - timedelta(days=7)
        elif period == "month":
            cutoff = now - timedelta(days=30)
        else:  # quarter
            cutoff = now - timedelta(days=90)

        recent_evidence = [
            self.serialize(dict(row))
            for row in all_evidence
            if row["payload"].get("captured_at")
            and datetime.fromisoformat(row["payload"]["captured_at"].replace("Z", "+00:00"))
            >= cutoff
        ]

        # Group by goal
        by_goal: dict[str, list[dict[str, Any]]] = {}
        for ev in recent_evidence:
            goal_id = ev.get("goal_id")
            if goal_id:
                by_goal.setdefault(goal_id, []).append(ev)

        # Group by kind
        by_kind: dict[str, int] = {}
        for ev in recent_evidence:
            kind = ev.get("evidence_kind", "unknown")
            by_kind[kind] = by_kind.get(kind, 0) + 1

        # Count task completions per goal
        task_completions_by_goal: dict[str, int] = {}
        for ev in recent_evidence:
            if ev.get("evidence_kind") == "task_completion":
                goal_id = ev.get("goal_id")
                if goal_id:
                    task_completions_by_goal[goal_id] = task_completions_by_goal.get(goal_id, 0) + 1

        return {
            "period": period,
            "total_evidence_count": len(recent_evidence),
            "by_kind": by_kind,
            "by_goal": {
                goal_id: {
                    "count": len(evs),
                    "kinds": list({e.get("evidence_kind") for e in evs}),
                    "task_completions": task_completions_by_goal.get(goal_id, 0),
                }
                for goal_id, evs in by_goal.items()
            },
            "recent_evidence": recent_evidence[:20],  # Last 20 for quick view
        }

    async def auto_create_task_evidence(
        self,
        profile: uuid.UUID,
        task: dict[str, Any],
        goal_id: uuid.UUID | None = None,
    ) -> dict[str, Any] | None:
        """Auto-create evidence when a task is completed."""
        if task.get("status") != "completed":
            return None

        # Use task's goal_id if not provided
        if not goal_id and task.get("goal_id"):
            goal_id = uuid.UUID(str(task["goal_id"]))

        return await self.create_evidence(
            profile=profile,
            kind="task_completion",
            payload={
                "title": f"Completed: {task['title']}",
                "description": task.get("description"),
                "task_title": task["title"],
                "task_type": task.get("task_type"),
                "priority": task.get("priority"),
                "estimated_minutes": task.get("estimated_minutes"),
            },
            goal_id=goal_id,
            task_id=uuid.UUID(str(task["id"])),
        )

    async def extract_evidence_from_journal(
        self,
        profile: uuid.UUID,
        journal_entry: dict[str, Any],
        goal_id: uuid.UUID | None = None,
    ) -> builtins.list[dict[str, Any]]:
        """
        Extract evidence from a journal entry using AI.

        This enables achievement-motivated users to automatically capture
        progress evidence from their reflections.
        """
        # This is a placeholder for AI extraction - in production, this would
        # call an AI service to extract structured evidence from journal text
        content = journal_entry.get("content", "")
        if not content:
            return []

        extracted = []

        # Simple heuristic extraction (replace with AI in production)
        # Look for completion indicators
        completion_patterns = [
            r"(completed?|finished|done|shipped|launched|published)\s+(.+?)[\.\n]",
            r"(achieved?|reached|hit)\s+(.+?)[\.\n]",
            r"(wrote|wrote|created|built|designed)\s+(.+?)[\.\n]",
        ]

        import re

        for pattern in completion_patterns:
            matches = re.findall(pattern, content, re.IGNORECASE)
            for match in matches:
                if isinstance(match, tuple):
                    action, detail = match[0], match[1]
                else:
                    action, detail = "completed", match

                evidence = await self.create_evidence(
                    profile=profile,
                    kind="reflection",
                    payload={
                        "title": f"Journal: {action.capitalize()} {detail[:100]}",
                        "description": f"Extracted from journal entry: {detail[:500]}",
                        "reflection_text": content[:1000],
                        "source": "journal_extraction",
                        "source_entry_id": str(journal_entry.get("id")),
                    },
                    goal_id=goal_id,
                )
                extracted.append(evidence)

        return extracted
