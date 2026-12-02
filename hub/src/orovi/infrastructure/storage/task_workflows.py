"""Transactional task transitions shared by local API workflows."""

import uuid
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import text

from orovi.infrastructure.database.models import Subtask, Task, TaskDependency
from orovi.infrastructure.storage.models_registry import (
    coerce_record,
    column_to_dict,
    stamp_sync_metadata,
)


class WorkflowError(ValueError):
    pass


def run_task_workflow(
    database: Any, action: Any, task_id: Any, owner_id: Any, payload: dict[str, Any]
) -> Any:
    with database.session() as session:
        # A database write lock also serializes graph changes across processes.
        session.execute(text("BEGIN IMMEDIATE"))
        task = session.get(Task, task_id)
        if (
            task is None
            or (task.deleted_at is not None and action != "restore")
            or task.owner_id != owner_id
        ):
            return None
        if action == "dependencies":
            target_ids = {uuid.UUID(str(value)) for value in payload["ids"]}
            targets = (
                session.query(Task)
                .filter(
                    Task.id.in_(target_ids), Task.owner_id == owner_id, Task.deleted_at.is_(None)
                )
                .all()
                if target_ids
                else []
            )
            if len(targets) != len(target_ids):
                raise WorkflowError("dependency_not_found")
            graph: dict[uuid.UUID, set[uuid.UUID]] = {}
            for edge in (
                session.query(TaskDependency)
                .join(Task, Task.id == TaskDependency.task_id)
                .filter(Task.owner_id == owner_id, Task.deleted_at.is_(None))
                .all()
            ):
                graph.setdefault(edge.task_id, set()).add(edge.depends_on_task_id)
            graph[task_id] = target_ids
            stack = list(target_ids)
            seen = set()
            while stack:
                node = stack.pop()
                if node == task_id:
                    raise WorkflowError("dependency_cycle")
                if node not in seen:
                    seen.add(node)
                    stack.extend(graph.get(node, set()))
            session.query(TaskDependency).filter(TaskDependency.task_id == task_id).delete()
            for target in target_ids:
                session.add(TaskDependency(task_id=task_id, depends_on_task_id=target))
        elif action == "restore":
            graph = {}
            active = {
                row.id
                for row in session.query(Task)
                .filter(Task.owner_id == owner_id, Task.deleted_at.is_(None))
                .all()
            } | {task_id}
            for edge in session.query(TaskDependency).all():
                if edge.task_id in active and edge.depends_on_task_id in active:
                    graph.setdefault(edge.task_id, set()).add(edge.depends_on_task_id)
            stack, seen = list(graph.get(task_id, set())), set()
            while stack:
                node = stack.pop()
                if node == task_id:
                    raise WorkflowError("dependency_cycle")
                if node not in seen:
                    seen.add(node)
                    stack.extend(graph.get(node, set()))
            if task.deleted_at is not None:
                task.deleted_at = None
                stamp_sync_metadata(
                    task, status="pending", bump_version=True, touch_updated_at=True
                )
        elif action == "complete":
            if task.status != "completed":
                for edge in (
                    session.query(TaskDependency).filter(TaskDependency.task_id == task_id).all()
                ):
                    blocker = session.get(Task, edge.depends_on_task_id)
                    if blocker and blocker.deleted_at is None and blocker.status != "completed":
                        raise WorkflowError("task_blocked")
                if task.sync_version != payload["version"]:
                    raise WorkflowError("task_changed")
                for key, value in coerce_record(Task, payload["changes"]).items():
                    setattr(task, key, value)
                task.status = "completed"
                task.progress_percent = 100
                task.completed_at = datetime.now(UTC)
                following = payload.get("next")
                if following and session.get(Task, uuid.UUID(str(following["id"]))) is None:
                    session.add(Task(**coerce_record(Task, following)))
                    for child in payload.get("subtasks", []):
                        session.add(Subtask(task_id=uuid.UUID(str(following["id"])), **child))
                stamp_sync_metadata(
                    task, status="pending", bump_version=True, touch_updated_at=True
                )
        else:
            raise WorkflowError("unknown_action")
        session.commit()
        session.refresh(task)
        return column_to_dict(task)
