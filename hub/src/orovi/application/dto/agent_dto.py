"""Pydantic DTOs for the Hermes agent API — ``/api/v1/agent/*``.

The wire shapes are a thin projection of the ``agent_tasks`` /
``agent_steps`` rows. Keeping them separate from the ORM is deliberate:
the storage layer carries sync columns (``sync_version``,
``sync_status``, ``deleted_at``) that must never leak into the client
contract.
"""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field

AutonomyLiteral = Literal["manual", "auto"]


class AgentRunCreateIn(BaseModel):
    """Body for ``POST /api/v1/agent/runs`` — delegate an outcome."""

    goal: str = Field(..., min_length=1, max_length=4000)
    title: str | None = Field(None, max_length=200)
    autonomy: AutonomyLiteral = "manual"
    context_note: str | None = Field(None, max_length=2000)


class AgentStepOut(BaseModel):
    """One step of a run, as shown on the timeline."""

    id: uuid.UUID
    step_index: int
    title: str
    rationale: str | None
    tool: str | None
    status: str
    summary: str | None = None
    error: str | None = None
    started_at: datetime | None = None
    finished_at: datetime | None = None


class AgentRunOut(BaseModel):
    """A Hermes run plus its steps."""

    id: uuid.UUID
    profile_id: uuid.UUID
    title: str
    goal: str
    status: str
    autonomy: str
    plan_summary: str | None
    result_summary: str | None
    model: str | None
    error: str | None
    created_at: datetime | None = None
    updated_at: datetime | None = None
    steps: list[AgentStepOut] = []


class AgentRunSummaryOut(BaseModel):
    """A run without its steps — for the history list."""

    id: uuid.UUID
    title: str
    goal: str
    status: str
    autonomy: str
    plan_summary: str | None
    result_summary: str | None
    created_at: datetime | None = None
    updated_at: datetime | None = None


class AgentToolOut(BaseModel):
    """A registered tool, so the UI can show what Hermes is able to do."""

    name: str
    description: str
    mutating: bool


class AgentCapabilitiesOut(BaseModel):
    """What Hermes can do on this hub right now."""

    tools: list[AgentToolOut]
    model: str | None = None
    max_steps: int = 8


def _extract_summary(step: dict[str, Any]) -> str | None:
    result = step.get("result")
    if isinstance(result, dict):
        summary = result.get("summary")
        if summary:
            return str(summary)
    return None


def serialize_step(step: dict[str, Any]) -> AgentStepOut:
    return AgentStepOut(
        id=uuid.UUID(str(step["id"])),
        step_index=int(step.get("step_index") or 0),
        title=str(step.get("title") or ""),
        rationale=step.get("rationale"),
        tool=step.get("tool"),
        status=str(step.get("status") or "pending"),
        summary=_extract_summary(step),
        error=step.get("error"),
        started_at=step.get("started_at"),
        finished_at=step.get("finished_at"),
    )


def serialize_run(run: dict[str, Any], *, include_steps: bool = True) -> AgentRunOut:
    steps = [serialize_step(s) for s in (run.get("steps") or [])]
    return AgentRunOut(
        id=uuid.UUID(str(run["id"])),
        profile_id=uuid.UUID(str(run["profile_id"])),
        title=str(run.get("title") or ""),
        goal=str(run.get("goal") or ""),
        status=str(run.get("status") or "planning"),
        autonomy=str(run.get("autonomy") or "manual"),
        plan_summary=run.get("plan_summary"),
        result_summary=run.get("result_summary"),
        model=run.get("model"),
        error=run.get("error"),
        created_at=run.get("created_at"),
        updated_at=run.get("updated_at"),
        steps=steps if include_steps else [],
    )


def serialize_run_summary(run: dict[str, Any]) -> AgentRunSummaryOut:
    return AgentRunSummaryOut(
        id=uuid.UUID(str(run["id"])),
        title=str(run.get("title") or ""),
        goal=str(run.get("goal") or ""),
        status=str(run.get("status") or "planning"),
        autonomy=str(run.get("autonomy") or "manual"),
        plan_summary=run.get("plan_summary"),
        result_summary=run.get("result_summary"),
        created_at=run.get("created_at"),
        updated_at=run.get("updated_at"),
    )
