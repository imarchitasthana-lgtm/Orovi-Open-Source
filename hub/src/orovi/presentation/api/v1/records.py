"""Authenticated CRUD for explicitly allowed product document domains."""

from __future__ import annotations

import json
import uuid
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import BaseModel, Field

from orovi.application.security.principal import Principal
from orovi.application.services.record_service import RecordService
from orovi.presentation.api.dependencies import get_current_profile
from orovi.presentation.api.responses import ok

Kind = Literal["projects", "notes", "collections", "automations", "reading_content"]
EvidenceKind = Literal[
    "task_completion", "metric", "artifact", "reflection", "milestone", "habit_streak"
]
router = APIRouter(prefix="/records", tags=["records"])


class RecordInput(BaseModel):
    payload: dict[str, Any]
    revision: int | None = Field(default=None, ge=1)
    model_config = {"extra": "forbid"}

    def clean(self) -> dict[str, Any]:
        if len(json.dumps(self.payload)) > 1_000_000:
            raise HTTPException(422, "Document exceeds 1 MB")
        if "title" in self.payload and not str(self.payload["title"]).strip():
            raise HTTPException(422, "Title is required")
        return {
            k: v
            for k, v in self.payload.items()
            if k not in {"id", "owner_id", "profile_id", "created_at", "updated_at", "revision"}
        }


class EvidenceInput(BaseModel):
    """Input for creating evidence linked to goals/tasks."""

    evidence_kind: EvidenceKind
    title: str = Field(..., max_length=200)
    description: str | None = None
    goal_id: uuid.UUID | None = None
    task_id: uuid.UUID | None = None
    # Flexible fields based on evidence kind
    metric_value: float | None = None
    metric_unit: str | None = None
    artifact_url: str | None = None
    artifact_type: str | None = None
    reflection_text: str | None = None
    model_config = {"extra": "forbid"}


class AutoEvidenceInput(BaseModel):
    """Input for auto-creating evidence from task completion."""

    task_id: uuid.UUID
    goal_id: uuid.UUID | None = None
    model_config = {"extra": "forbid"}


@router.get("/{kind}")
async def list_records(
    kind: Kind, request: Request, principal: Annotated[Principal, Depends(get_current_profile)]
) -> Any:
    return ok(
        await RecordService(request.app.state.container.primary_store).list(
            principal.profile_id, kind
        )
    )


@router.post("/{kind}", status_code=201)
async def create_record(
    kind: Kind,
    body: RecordInput,
    request: Request,
    principal: Annotated[Principal, Depends(get_current_profile)],
) -> Any:
    return ok(
        await RecordService(request.app.state.container.primary_store).create(
            principal.profile_id, kind, body.clean()
        )
    )


@router.get("/{kind}/{identity}")
async def get_record(
    kind: Kind,
    identity: uuid.UUID,
    request: Request,
    principal: Annotated[Principal, Depends(get_current_profile)],
) -> Any:
    service = RecordService(request.app.state.container.primary_store)
    row = await service.get(principal.profile_id, kind, identity)
    if row is None:
        raise HTTPException(404, "Record not found")
    return ok(service.serialize(row))


@router.patch("/{kind}/{identity}")
async def update_record(
    kind: Kind,
    identity: uuid.UUID,
    body: RecordInput,
    request: Request,
    principal: Annotated[Principal, Depends(get_current_profile)],
) -> Any:
    service = RecordService(request.app.state.container.primary_store)
    row = await service.get(principal.profile_id, kind, identity)
    if row is None:
        raise HTTPException(404, "Record not found")
    result = await service.update(row, body.clean(), body.revision or row["sync_version"])
    if result is None:
        raise HTTPException(409, "This record changed on another device. Reload before saving.")
    return ok(result)


@router.delete("/{kind}/{identity}")
async def delete_record(
    kind: Kind,
    identity: uuid.UUID,
    request: Request,
    principal: Annotated[Principal, Depends(get_current_profile)],
) -> Any:
    service = RecordService(request.app.state.container.primary_store)
    row = await service.get(principal.profile_id, kind, identity)
    if row is None:
        raise HTTPException(404, "Record not found")
    await service.store.delete("product_records", identity)
    return ok({"deleted": True})


# Evidence endpoints
@router.post("/evidence", status_code=201)
async def create_evidence(
    body: EvidenceInput,
    request: Request,
    principal: Annotated[Principal, Depends(get_current_profile)],
) -> Any:
    """Create evidence linked to a goal and/or task."""
    service = RecordService(request.app.state.container.primary_store)
    payload = body.model_dump(exclude={"evidence_kind", "goal_id", "task_id"})
    return ok(
        await service.create_evidence(
            principal.profile_id,
            body.evidence_kind,
            payload,
            body.goal_id,
            body.task_id,
        )
    )


@router.post("/evidence/auto", status_code=201)
async def auto_create_evidence(
    body: AutoEvidenceInput,
    request: Request,
    principal: Annotated[Principal, Depends(get_current_profile)],
) -> Any:
    """Auto-create evidence when a task is completed."""
    service = RecordService(request.app.state.container.primary_store)
    # For now, fetch task directly
    task = await service.store.get("tasks", body.task_id)
    if not task or str(task.get("owner_id")) != str(principal.profile_id):
        raise HTTPException(404, "Task not found")

    evidence = await service.auto_create_task_evidence(principal.profile_id, task, body.goal_id)
    if evidence is None:
        raise HTTPException(400, "Task not completed or evidence already exists")
    return ok(evidence)


@router.get("/goals/{goal_id}/evidence")
async def get_goal_evidence(
    goal_id: uuid.UUID,
    request: Request,
    principal: Annotated[Principal, Depends(get_current_profile)],
) -> Any:
    """Get all evidence linked to a specific goal."""
    service = RecordService(request.app.state.container.primary_store)
    evidence = await service.get_evidence_for_goal(principal.profile_id, goal_id)
    return ok(evidence)


@router.get("/summary")
async def get_evidence_summary(
    request: Request,
    principal: Annotated[Principal, Depends(get_current_profile)],
    period: Literal["week", "month", "quarter"] = Query(default="week"),
) -> Any:
    """Get evidence summary for weekly/monthly review."""
    service = RecordService(request.app.state.container.primary_store)
    summary = await service.get_evidence_summary(principal.profile_id, period)
    return ok(summary)


@router.post("/evidence/extract-from-journal", status_code=201)
async def extract_evidence_from_journal(
    body: dict[str, Any],
    request: Request,
    principal: Annotated[Principal, Depends(get_current_profile)],
) -> Any:
    """Extract evidence from a journal entry using AI."""
    service = RecordService(request.app.state.container.primary_store)

    journal_entry_id = body.get("journal_entry_id")
    goal_id = body.get("goal_id")

    if not journal_entry_id:
        raise HTTPException(422, "journal_entry_id is required")

    # Fetch the journal entry
    journal_entry = await service.store.get("journal_entries", uuid.UUID(journal_entry_id))
    if not journal_entry or str(journal_entry.get("profile_id")) != str(principal.profile_id):
        raise HTTPException(404, "Journal entry not found")

    extracted = await service.extract_evidence_from_journal(
        principal.profile_id,
        journal_entry,
        uuid.UUID(goal_id) if goal_id else None,
    )

    return ok(
        {
            "extracted_count": len(extracted),
            "evidence": extracted,
        }
    )
