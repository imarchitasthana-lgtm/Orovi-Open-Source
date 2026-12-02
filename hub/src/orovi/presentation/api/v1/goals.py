"""Goal CRUD endpoints."""

from __future__ import annotations

import uuid
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Request, status

from orovi.application.dto.goal_dto import (
    GoalArea,
    GoalCreateIn,
    GoalOut,
    GoalStatus,
    GoalUpdateIn,
    MilestoneCreateIn,
    MilestoneOrderIn,
    MilestoneOut,
    MilestoneStatus,
    MilestoneUpdateIn,
    serialize_date,
)
from orovi.application.security.principal import Principal
from orovi.application.services.goal_service import GoalService
from orovi.application.services.record_service import RecordService
from orovi.presentation.api.dependencies import get_current_profile
from orovi.presentation.api.responses import ok

router = APIRouter(prefix="/goals", tags=["goals"])


def _serialize_milestone(milestone: dict[str, Any]) -> dict[str, Any]:
    """Project a store-flavored milestone row onto ``MilestoneOut``."""

    return MilestoneOut(
        id=milestone["id"],
        goal_id=milestone["goal_id"],
        title=milestone["title"],
        description=milestone.get("description"),
        target_date=serialize_date(milestone.get("target_date")),
        completed_at=milestone.get("completed_at"),
        status=MilestoneStatus(milestone["status"]),
        sort_order=milestone.get("sort_order") or 0,
        progress_percent=milestone.get("progress_percent") or 0,
    ).model_dump(mode="json")


def _serialize_goal(goal: dict[str, Any]) -> dict[str, Any]:
    """Project a store-flavored goal row onto the ``GoalOut`` wire shape.

    The store row uses ``profile_id`` as the owner column; the wire
    contract names it ``owner_id``. Related-id arrays are always
    emitted as empty lists (the backend does not track those links
    yet) so the client schema stays satisfied.
    """

    milestones = goal.get("milestones") or []
    return GoalOut(
        id=goal["id"],
        owner_id=goal["profile_id"],
        household_id=goal["household_id"],
        title=goal["title"],
        description=goal.get("description"),
        motivation=goal.get("motivation"),
        area=GoalArea(goal["area"]),
        custom_area_label=goal.get("custom_area_label"),
        status=GoalStatus(goal["status"]),
        importance=goal.get("importance") or 3,
        created_at=goal["created_at"],
        updated_at=goal["updated_at"],
        target_date=serialize_date(goal.get("target_date")),
        completed_at=goal.get("completed_at"),
        progress_percent=goal.get("progress_percent") or 0,
        milestones=[MilestoneOut.model_validate(_serialize_milestone(m)) for m in milestones],
        related_task_ids=goal.get("related_task_ids") or [],
    ).model_dump(mode="json")


def _goal_not_found() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail={"code": "goal_not_found", "message": "Goal not found"},
    )


def _milestone_not_found() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail={"code": "milestone_not_found", "message": "Milestone not found"},
    )


@router.get("")
async def list_goals(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    service = GoalService(request.app.state.container.primary_store)
    goals = await service.list_goals(current_principal.profile_id)
    return ok([_serialize_goal(g) for g in goals])


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_goal(
    request: Request,
    body: GoalCreateIn,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    if current_principal.household_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "household_required",
                "message": "No household provisioned for this profile",
            },
        )
    service = GoalService(request.app.state.container.primary_store)
    goal = await service.create_goal(
        body,
        profile_id=current_principal.profile_id,
        household_id=current_principal.household_id,
    )
    return ok(_serialize_goal(goal))


@router.get("/{goal_id}")
async def get_goal(
    request: Request,
    goal_id: uuid.UUID,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    service = GoalService(request.app.state.container.primary_store)
    goal = await service.get_goal(goal_id, current_principal.profile_id)
    if not goal:
        raise _goal_not_found()
    return ok(_serialize_goal(goal))


@router.patch("/{goal_id}")
async def update_goal(
    request: Request,
    goal_id: uuid.UUID,
    body: GoalUpdateIn,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    service = GoalService(request.app.state.container.primary_store)
    goal = await service.update_goal(goal_id, body, current_principal.profile_id)
    if not goal:
        raise _goal_not_found()
    return ok(_serialize_goal(goal))


@router.post("/{goal_id}/milestones", status_code=status.HTTP_201_CREATED)
async def create_milestone(
    request: Request,
    goal_id: uuid.UUID,
    body: MilestoneCreateIn,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    service = GoalService(request.app.state.container.primary_store)
    milestone = await service.create_milestone(goal_id, body, current_principal.profile_id)
    if milestone is None:
        raise _goal_not_found()
    return ok(_serialize_milestone(milestone))


@router.put("/{goal_id}/milestones/order")
async def reorder_milestones(
    request: Request,
    goal_id: uuid.UUID,
    body: MilestoneOrderIn,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    service = GoalService(request.app.state.container.primary_store)
    milestones = await service.reorder_milestones(
        goal_id, body.milestone_ids, current_principal.profile_id
    )
    if milestones is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "invalid_milestone_order",
                "message": "Milestone ids must match the goal's milestone set",
            },
        )
    return ok([_serialize_milestone(m) for m in milestones])


@router.delete("/{goal_id}/milestones/{milestone_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_milestone(
    request: Request,
    goal_id: uuid.UUID,
    milestone_id: uuid.UUID,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> None:
    service = GoalService(request.app.state.container.primary_store)
    deleted = await service.delete_milestone(goal_id, milestone_id, current_principal.profile_id)
    if not deleted:
        raise _milestone_not_found()


@router.patch("/{goal_id}/milestones/{milestone_id}")
async def update_milestone(
    request: Request,
    goal_id: uuid.UUID,
    milestone_id: uuid.UUID,
    body: MilestoneUpdateIn,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    service = GoalService(request.app.state.container.primary_store)
    milestone = await service.update_milestone(
        goal_id,
        milestone_id,
        body,
        current_principal.profile_id,
    )
    if milestone is None:
        # Same 404 for a missing goal or a milestone that does not
        # belong to it — never leak row existence.
        raise _milestone_not_found()
    return ok(_serialize_milestone(milestone))


@router.delete("/{goal_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_goal(
    request: Request,
    goal_id: uuid.UUID,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> None:
    service = GoalService(request.app.state.container.primary_store)
    deleted = await service.delete_goal(goal_id, current_principal.profile_id)
    if not deleted:
        raise _goal_not_found()


@router.get("/{goal_id}/evidence")
async def get_goal_evidence(
    request: Request,
    goal_id: uuid.UUID,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> Any:
    """Get all evidence linked to a specific goal for achievement visualization."""
    record_service = RecordService(request.app.state.container.primary_store)
    evidence = await record_service.get_evidence_for_goal(current_principal.profile_id, goal_id)

    # Also get goal details for context
    goal_service = GoalService(request.app.state.container.primary_store)
    goal = await goal_service.get_goal(goal_id, current_principal.profile_id)

    # Compute progress stats
    task_completions = [e for e in evidence if e.get("evidence_kind") == "task_completion"]
    metrics = [e for e in evidence if e.get("evidence_kind") == "metric"]
    artifacts = [e for e in evidence if e.get("evidence_kind") == "artifact"]
    reflections = [e for e in evidence if e.get("evidence_kind") == "reflection"]
    milestones = [e for e in evidence if e.get("evidence_kind") == "milestone"]

    return ok(
        {
            "goal_id": str(goal_id),
            "goal_title": goal["title"] if goal else "Unknown Goal",
            "goal_progress_percent": goal.get("progress_percent", 0) if goal else 0,
            "evidence": evidence,
            "summary": {
                "total_evidence_count": len(evidence),
                "task_completions": len(task_completions),
                "metrics_recorded": len(metrics),
                "artifacts_linked": len(artifacts),
                "reflections": len(reflections),
                "milestones_completed": len(milestones),
            },
            "progress_text": f"You've completed {len(task_completions)} tasks toward '{goal['title'] if goal else 'this goal'}'",  # noqa: E501
        }
    )
