"""Task application service."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Any

from orovi.application.dto.task_dto import SubtaskCreate, TaskCreate, TaskUpdate
from orovi.application.services.record_service import RecordService
from orovi.application.services.task_recurrence import next_occurrence
from orovi.infrastructure.storage.table_store import TableStore
from orovi.infrastructure.storage.task_workflows import WorkflowError


class TaskService:
    """Application service for task management."""

    TABLE = "tasks"
    SUBTASK_TABLE = "subtasks"

    def __init__(
        self, primary_store: TableStore, record_service: RecordService | None = None
    ) -> None:
        self._primary = primary_store
        self._records = record_service or RecordService(primary_store)

    async def _owned_task(self, task_id: uuid.UUID, user_id: uuid.UUID) -> dict[str, Any] | None:
        task = await self._primary.get(self.TABLE, task_id)
        if task is None:
            return None
        if str(task.get("owner_id")) != str(user_id):
            return None
        return task

    async def _validate_goal(self, goal_id: uuid.UUID | None, user_id: uuid.UUID) -> None:
        if goal_id is None:
            return
        goal = await self._primary.get("goals", goal_id)
        if goal is None or str(goal.get("profile_id")) != str(user_id):
            raise WorkflowError("goal_not_found")

    async def list_tasks(self, user_id: uuid.UUID) -> list[dict[str, Any]]:
        # ``TableStore.list`` returns ``Sequence[dict[str, Any]]`` per
        # ADR-009; application callers still want a concrete ``list``
        # (mutations across CRUD plus downstream ``ok()`` envelope), so
        # we materialise at the boundary.
        tasks = list(await self._primary.list(self.TABLE, filters={"owner_id": user_id}))
        # Attach subtasks uniformly across CRUD. Each task is fetched
        # by id and the parents + children are returned as the full
        # ``TaskResponse`` aggregate.
        for task in tasks:
            task["subtasks"] = await self._subtasks_for(task["id"])
        for task in tasks:
            await self._attach_workflow(task)
        return tasks

    async def get_task(self, task_id: uuid.UUID, user_id: uuid.UUID) -> dict[str, Any] | None:
        task = await self._owned_task(task_id, user_id)
        if task is None:
            return None
        task["subtasks"] = await self._subtasks_for(task_id)
        await self._attach_workflow(task)
        return task

    async def create_task(
        self,
        data: TaskCreate,
        creator_id: uuid.UUID,
        household_id: uuid.UUID,
    ) -> dict[str, Any]:
        await self._validate_goal(data.goal_id, creator_id)
        record = data.model_dump(exclude={"subtasks", "recurrence_timezone"})
        record["recurrence_rule"] = {"timezone": data.recurrence_timezone or "UTC"}
        record["household_id"] = household_id
        record["owner_id"] = creator_id
        record["created_by_id"] = creator_id
        record["assigned_to_id"] = data.assigned_to_id if data.assigned_to_id else creator_id
        record["progress_percent"] = 0
        record["status"] = "pending"
        task = await self._primary.insert(self.TABLE, record)

        for subtask_data in data.subtasks:
            subtask_record = subtask_data.model_dump()
            subtask_record["task_id"] = task["id"]
            await self._primary.insert(self.SUBTASK_TABLE, subtask_record)

        # Load subtasks so the caller sees the full aggregate (parent +
        # children) instead of a silent ``subtasks: []`` shape. Subtasks
        # live in their own table — there is no SQLAlchemy relationship
        # in ``LocalTableStore`` because the storage layer is dict-
        # oriented; we fetch explicitly and attach under the contract
        # field expected by ``TaskResponse``.
        task["subtasks"] = await self._subtasks_for(task["id"])
        await self._attach_workflow(task)
        return task

    async def _subtasks_for(self, task_id: uuid.UUID) -> list[dict[str, Any]]:
        # Materialise ``Sequence -> list`` at the application boundary
        # (see ``list_tasks`` for the ADR-009 rationale).
        return sorted(
            await self._primary.list(self.SUBTASK_TABLE, filters={"task_id": task_id}),
            key=lambda item: (item["sort_order"], str(item["id"])),
        )

    async def update_task(
        self,
        task_id: uuid.UUID,
        data: TaskUpdate,
        user_id: uuid.UUID,
    ) -> dict[str, Any] | None:
        existing = await self._owned_task(task_id, user_id)
        if existing is None:
            return None
        record = {
            k: v
            for k, v in data.model_dump(exclude_unset=True, exclude={"recurrence_timezone"}).items()
            if v is not None or k in {"description", "deadline", "estimated_minutes", "goal_id"}
        }
        if "goal_id" in record:
            await self._validate_goal(record["goal_id"], user_id)
        if "recurrence_timezone" in data.model_fields_set or "deadline" in record:
            rule = dict(existing.get("recurrence_rule") or {})
            if data.recurrence_timezone:
                if data.recurrence_timezone != rule.get("timezone", "UTC"):
                    rule.pop("anchor_day", None)
                rule["timezone"] = data.recurrence_timezone
            if "deadline" in record:
                previous = existing.get("deadline")
                if isinstance(previous, str):
                    previous = datetime.fromisoformat(previous.replace("Z", "+00:00"))
                if previous and previous.tzinfo is None:
                    previous = previous.replace(tzinfo=UTC)
                if record["deadline"] != previous:
                    rule.pop("anchor_day", None)
            record["recurrence_rule"] = rule
        combined = {**existing, **record}
        if combined.get("recurrence_freq", "none") != "none" and combined.get("deadline") is None:
            raise WorkflowError("recurring_deadline_required")
        if record.get("status") == "completed" and existing["status"] != "completed":
            children = await self._subtasks_for(task_id)
            following = next_occurrence(existing, children, record)
            updated = await self._primary.task_workflow(
                "complete",
                task_id,
                user_id,
                {
                    "version": existing["sync_version"],
                    "changes": record,
                    "next": following,
                    "subtasks": [
                        {"title": child["title"], "sort_order": child["sort_order"]}
                        for child in children
                    ],
                },
            )
            if updated:
                await self._attach_workflow(updated)
                updated["subtasks"] = await self._subtasks_for(task_id)
                # Auto-create evidence for achievement-motivated users
                await self._records.auto_create_task_evidence(user_id, updated)
            return updated
        if record.get("status") == "in_progress":
            await self._attach_workflow(existing)
            if existing["blocked_by_ids"]:
                raise WorkflowError("task_blocked")
        if "status" in record:
            record["completed_at"] = (
                existing.get("completed_at") or datetime.now(UTC)
                if record["status"] == "completed"
                else None
            )
            if record["status"] == "completed":
                record["progress_percent"] = 100
            elif existing["status"] == "completed" and "progress_percent" not in record:
                children = await self._subtasks_for(task_id)
                record["progress_percent"] = (
                    round(100 * sum(child["is_completed"] for child in children) / len(children))
                    if children
                    else 0
                )
        if not record:
            updated = await self._primary.get(self.TABLE, task_id)
        else:
            updated = await self._primary.update(self.TABLE, task_id, record)
        if updated is None:
            return None
        # Subtasks live in their own table; attach them so the
        # ``TaskResponse`` aggregate is uniform across CRUD.
        updated["subtasks"] = await self._subtasks_for(task_id)
        await self._attach_workflow(updated)
        return updated

    async def delete_task(self, task_id: uuid.UUID, user_id: uuid.UUID) -> bool:
        if await self._owned_task(task_id, user_id) is None:
            return False
        return await self._primary.delete(self.TABLE, task_id)

    async def list_deleted(self, user_id: Any) -> Any:
        rows = await self._primary.list(
            self.TABLE, filters={"owner_id": user_id}, include_deleted=True
        )
        return [
            {"id": str(t["id"]), "title": t["title"], "deleted_at": t["deleted_at"]}
            for t in rows
            if t.get("deleted_at")
        ]

    async def restore_task(self, task_id: Any, user_id: Any) -> Any:
        row = await self._primary.task_workflow("restore", task_id, user_id, {})
        if row is None:
            return None
        return await self.get_task(task_id, user_id)

    async def add_subtask(
        self, task_id: uuid.UUID, data: SubtaskCreate, user_id: uuid.UUID
    ) -> dict[str, Any] | None:
        if await self._owned_task(task_id, user_id) is None:
            return None
        children = await self._subtasks_for(task_id)
        await self._primary.insert(
            self.SUBTASK_TABLE,
            {
                "task_id": task_id,
                "title": data.title,
                "sort_order": max((child["sort_order"] for child in children), default=-1) + 1,
            },
        )
        return await self._refresh_checklist(task_id, user_id)

    async def change_subtask(
        self,
        task_id: uuid.UUID,
        subtask_id: uuid.UUID,
        user_id: uuid.UUID,
        *,
        completed: bool | None = None,
        delete: bool = False,
    ) -> dict[str, Any] | None:
        if await self._owned_task(task_id, user_id) is None:
            return None
        child = await self._primary.get(self.SUBTASK_TABLE, subtask_id)
        if child is None or str(child["task_id"]) != str(task_id):
            return None
        if delete:
            await self._primary.delete(self.SUBTASK_TABLE, subtask_id)
        else:
            await self._primary.update(self.SUBTASK_TABLE, subtask_id, {"is_completed": completed})
        return await self._refresh_checklist(task_id, user_id)

    async def _refresh_checklist(
        self, task_id: uuid.UUID, user_id: uuid.UUID
    ) -> dict[str, Any] | None:
        children = await self._subtasks_for(task_id)
        task = await self._owned_task(task_id, user_id)
        if task is None:
            return None
        if task["status"] not in {"completed", "archived"}:
            progress = (
                round(100 * sum(child["is_completed"] for child in children) / len(children))
                if children
                else 0
            )
            await self._primary.update(
                self.TABLE,
                task_id,
                {"progress_percent": progress},
                where={"status": task["status"]},
            )
        return await self.get_task(task_id, user_id)

    async def _attach_workflow(self, task: dict[str, Any]) -> None:
        task["recurrence_timezone"] = (task.get("recurrence_rule") or {}).get("timezone", "UTC")
        edges = await self._primary.list("task_dependencies", filters={"task_id": task["id"]})
        task["dependency_ids"] = []
        task["blocked_by_ids"] = []
        for edge in edges:
            dependency = await self._primary.get("tasks", edge["depends_on_task_id"])
            if dependency and str(dependency["owner_id"]) == str(task["owner_id"]):
                task["dependency_ids"].append(dependency["id"])
                if dependency["status"] != "completed":
                    task["blocked_by_ids"].append(dependency["id"])

    async def set_dependencies(self, task_id: Any, ids: Any, user_id: Any) -> Any:
        updated = await self._primary.task_workflow(
            "dependencies", task_id, user_id, {"ids": list(dict.fromkeys(ids))}
        )
        return await self.get_task(task_id, user_id) if updated else None
