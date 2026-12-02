"""Task CRUD endpoints."""

from __future__ import annotations

import uuid
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, Field

from orovi.application.dto.task_dto import (
    SubtaskCreate,
    SubtaskUpdate,
    TaskCreate,
    TaskResponse,
    TaskUpdate,
)
from orovi.application.security.principal import Principal
from orovi.application.services.task_service import TaskService
from orovi.presentation.api.dependencies import get_current_profile
from orovi.presentation.api.responses import ok

router = APIRouter(prefix="/tasks", tags=["tasks"])


def _serialize_task(task: dict[str, Any]) -> dict[str, Any]:
    """Project a task aggregate onto the public ``TaskResponse`` shape.

    Primary-store dicts carry storage-flavored columns (``sync_version``,
    ``sync_status``, ``created_at``, ``updated_at``, ``deleted_at``,
    ``recurrence_rule``). ``TaskResponse`` is the published wire contract
    for ``/tasks/``; this is the single point where the store-flavored
    shape is reshaped into the wire shape. Pydantic's default
    ``extra="ignore"`` policy quietly drops store-only fields, and
    ``mode="json"`` stringifies UUIDs and ISO-dates.

    Invariant: ``task`` MUST cover every field declared by
    ``TaskResponse``. If a developer adds a derived field such as
    ``subtask_count`` later, update the application service to
    compute it before this projector touches the dict — adding a
    derived field to the DTO without filling it in here will raise
    Pydantic ``ValidationError``, which the global envelope handler
    converts to a 422 ``validation_error`` response.
    """

    return TaskResponse.model_validate(task).model_dump(mode="json")


def _task_not_found() -> HTTPException:
    """Standard 404 envelope so ``error.code`` is stable for clients."""

    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail={"code": "task_not_found", "message": "Task not found"},
    )


def _validate_personal_assignment(body: TaskCreate | TaskUpdate, profile_id: uuid.UUID) -> None:
    if body.assigned_to_id is not None and body.assigned_to_id != profile_id:
        raise HTTPException(
            status_code=422,
            detail={
                "code": "personal_task_required",
                "message": "Tasks belong to your own account",
            },
        )


@router.get("")
async def list_tasks(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    """List every task assigned to the authenticated user.

    ``TaskService.list_tasks`` performs N+1 reads (one subtasks batch
    per task). Acceptable for the single-operator Phase 1 traffic
    profile; a single ``subtasks WHERE task_id = ANY(...)`` query is
    the Phase 2 batching goal tracked under the sync engine story.
    """

    service = TaskService(request.app.state.container.primary_store)
    tasks = await service.list_tasks(current_principal.profile_id)
    return ok([_serialize_task(t) for t in tasks])


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_task(
    request: Request,
    body: TaskCreate,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    service = TaskService(request.app.state.container.primary_store)
    _validate_personal_assignment(body, current_principal.profile_id)
    task = await service.create_task(
        body,
        creator_id=current_principal.profile_id,
        household_id=current_principal.household_id or current_principal.profile_id,
    )
    return ok(_serialize_task(task))


@router.get("/trash")
async def task_trash(
    request: Request, principal: Annotated[Principal, Depends(get_current_profile)]
) -> Any:
    return ok(
        await TaskService(request.app.state.container.primary_store).list_deleted(
            principal.profile_id
        )
    )


@router.post("/{task_id}/restore")
async def restore_task(
    task_id: uuid.UUID,
    request: Request,
    principal: Annotated[Principal, Depends(get_current_profile)],
) -> Any:
    task = await TaskService(request.app.state.container.primary_store).restore_task(
        task_id, principal.profile_id
    )
    if not task:
        raise _task_not_found()
    return ok(_serialize_task(task))


@router.get("/{task_id}")
async def get_task(
    request: Request,
    task_id: uuid.UUID,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    service = TaskService(request.app.state.container.primary_store)
    task = await service.get_task(task_id, current_principal.profile_id)
    if not task:
        raise _task_not_found()
    return ok(_serialize_task(task))


@router.patch("/{task_id}")
async def update_task(
    request: Request,
    task_id: uuid.UUID,
    body: TaskUpdate,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    service = TaskService(request.app.state.container.primary_store)
    _validate_personal_assignment(body, current_principal.profile_id)
    task = await service.update_task(task_id, body, current_principal.profile_id)
    if not task:
        raise _task_not_found()
    return ok(_serialize_task(task))


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task(
    request: Request,
    task_id: uuid.UUID,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> None:
    service = TaskService(request.app.state.container.primary_store)
    deleted = await service.delete_task(task_id, current_principal.profile_id)
    if not deleted:
        raise _task_not_found()


@router.post("/{task_id}/subtasks", status_code=status.HTTP_201_CREATED)
async def add_subtask(
    request: Request,
    task_id: uuid.UUID,
    body: SubtaskCreate,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    service = TaskService(request.app.state.container.primary_store)
    task = await service.add_subtask(task_id, body, current_principal.profile_id)
    if task is None:
        raise _task_not_found()
    return ok(_serialize_task(task))


@router.patch("/{task_id}/subtasks/{subtask_id}")
async def update_subtask(
    request: Request,
    task_id: uuid.UUID,
    subtask_id: uuid.UUID,
    body: SubtaskUpdate,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    service = TaskService(request.app.state.container.primary_store)
    task = await service.change_subtask(
        task_id, subtask_id, current_principal.profile_id, completed=body.is_completed
    )
    if task is None:
        raise _task_not_found()
    return ok(_serialize_task(task))


@router.delete("/{task_id}/subtasks/{subtask_id}")
async def delete_subtask(
    request: Request,
    task_id: uuid.UUID,
    subtask_id: uuid.UUID,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    service = TaskService(request.app.state.container.primary_store)
    task = await service.change_subtask(
        task_id, subtask_id, current_principal.profile_id, delete=True
    )
    if task is None:
        raise _task_not_found()
    return ok(_serialize_task(task))


class DependenciesIn(BaseModel):
    ids: list[uuid.UUID] = Field(max_length=100)


@router.put("/{task_id}/dependencies")
async def set_dependencies(
    request: Request,
    task_id: uuid.UUID,
    body: DependenciesIn,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> Any:
    service = TaskService(request.app.state.container.primary_store)
    task = await service.set_dependencies(task_id, body.ids, current_principal.profile_id)
    if task is None:
        raise _task_not_found()
    return ok(_serialize_task(task))
