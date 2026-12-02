"""Hermes agent routes — ``/api/v1/agent/*``.

Public surface:

* ``GET  /api/v1/agent/capabilities`` — the tools Hermes can use here,
  so the UI can show what the agent is able to do before delegating.
* ``POST /api/v1/agent/runs`` — delegate an outcome. Plans and (for
  ``autonomy=auto``) executes it.
* ``GET  /api/v1/agent/runs`` — the caller's runs, newest first.
* ``GET  /api/v1/agent/runs/{run_id}`` — one run with its step timeline.
* ``POST /api/v1/agent/runs/{run_id}/approve`` — approve a planned run
  and execute it.
* ``POST /api/v1/agent/runs/{run_id}/cancel`` — stop a run before it
  finishes; pending steps are marked skipped.

Auth: ``get_current_profile`` — every action is scoped to the caller's
own profile, and a run owned by someone else 404s exactly like a run
that does not exist.
"""

from __future__ import annotations

import uuid
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status

from orovi.application.agent.agent_prompts import MAX_STEPS
from orovi.application.agent.agent_tools import ToolRegistry
from orovi.application.agent.agent_types import (
    AgentPlanningError,
    AgentStateError,
    ToolContext,
)
from orovi.application.dto.agent_dto import (
    AgentCapabilitiesOut,
    AgentRunCreateIn,
    AgentToolOut,
    serialize_run,
    serialize_run_summary,
)
from orovi.application.security.principal import Principal
from orovi.presentation.api.ai_limits import enforce_ai_rate_limit
from orovi.presentation.api.dependencies import get_current_profile
from orovi.presentation.api.responses import ok

router = APIRouter(prefix="/agent", tags=["agent"])


def _service(request: Request) -> Any:
    return request.app.state.container.agent_service


def _run_not_found() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail={"code": "agent_run_not_found", "message": "Agent run not found"},
    )


@router.get("/capabilities")
async def agent_capabilities(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    """List the tools Hermes may use on this hub."""

    catalog_registry = ToolRegistry(
        ToolContext(
            profile_id=current_principal.profile_id,
            household_id=current_principal.household_id,
            services={},
        )
    )
    container = request.app.state.container
    payload = AgentCapabilitiesOut(
        tools=[
            AgentToolOut(name=s.name, description=s.description, mutating=s.mutating)
            for s in catalog_registry.specs()
        ],
        model=container.settings.ai_default_active_model or None,
        max_steps=MAX_STEPS,
    )
    return ok(payload.model_dump(mode="json"))


@router.post(
    "/runs", dependencies=[Depends(enforce_ai_rate_limit)], status_code=status.HTTP_201_CREATED
)
async def create_run(
    body: AgentRunCreateIn,
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    """Delegate an outcome to Hermes."""

    from orovi.application.services.personal_ai import personal_agent_service

    service = await personal_agent_service(
        request.app.state.container, current_principal.profile_id
    )
    try:
        run = await service.create_run(
            current_principal.profile_id,
            goal=body.goal,
            household_id=current_principal.household_id,
            title=body.title,
            autonomy=body.autonomy,
            context_note=body.context_note,
        )
    except AgentPlanningError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "agent_planning_failed", "message": str(exc)},
        ) from exc
    return ok(serialize_run(run).model_dump(mode="json"))


@router.get("/runs")
async def list_runs(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
    limit: Annotated[int, Query(ge=1, le=100)] = 30,
) -> dict[str, Any]:
    service = _service(request)
    runs = await service.list_runs(current_principal.profile_id, limit=limit)
    return ok([serialize_run_summary(r).model_dump(mode="json") for r in runs])


@router.get("/runs/{run_id}")
async def get_run(
    run_id: uuid.UUID,
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    service = _service(request)
    run = await service.get_run(current_principal.profile_id, run_id)
    if run is None:
        raise _run_not_found()
    return ok(serialize_run(run).model_dump(mode="json"))


@router.post("/runs/{run_id}/approve", dependencies=[Depends(enforce_ai_rate_limit)])
async def approve_run(
    run_id: uuid.UUID,
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    service = _service(request)
    try:
        run = await service.approve_run(current_principal.profile_id, run_id)
    except AgentStateError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "agent_invalid_state", "message": str(exc)},
        ) from exc
    if run is None:
        raise _run_not_found()
    return ok(serialize_run(run).model_dump(mode="json"))


@router.post("/runs/{run_id}/cancel")
async def cancel_run(
    run_id: uuid.UUID,
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    service = _service(request)
    try:
        run = await service.cancel_run(current_principal.profile_id, run_id)
    except AgentStateError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "agent_invalid_state", "message": str(exc)},
        ) from exc
    if run is None:
        raise _run_not_found()
    return ok(serialize_run(run).model_dump(mode="json"))
