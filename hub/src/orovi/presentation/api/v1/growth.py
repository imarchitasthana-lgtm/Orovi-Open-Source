import uuid
from datetime import date
from typing import Annotated, Any, Literal
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import APIRouter, Depends, HTTPException, Request
from httpx import HTTPStatusError
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.exc import IntegrityError

from orovi.application.security.principal import Principal
from orovi.application.services.growth_service import GrowthService
from orovi.application.services.record_service import RecordService
from orovi.infrastructure.storage.table_store import TableStore
from orovi.presentation.api.dependencies import get_current_profile
from orovi.presentation.api.responses import ok

router = APIRouter(prefix="/growth", tags=["growth"])
CurrentProfile = Annotated[Principal, Depends(get_current_profile)]


class GrowthInput(BaseModel):
    model_config = {"extra": "forbid"}


class IdentityIn(GrowthInput):
    becoming: str = Field(min_length=1, max_length=500)
    constraints: str = Field(default="", max_length=1000)
    timezone: str = "UTC"
    ai_context_enabled: bool = True
    revision: int | None = Field(default=None, ge=1)


class OutcomeIn(GrowthInput):
    id: uuid.UUID
    goal_id: uuid.UUID
    title: str = Field(min_length=1, max_length=200)
    task_ids: list[uuid.UUID] = Field(default_factory=list, max_length=30)
    completed: bool = False

    @field_validator("title")
    @classmethod
    def clean_title(cls, value: Any) -> Any:
        if not value.strip():
            raise ValueError("A title is required")
        return value.strip()


class PlanIn(GrowthInput):
    outcomes: list[OutcomeIn] = Field(max_length=5)
    daily_capacity_minutes: int = Field(default=90, ge=15, le=720)
    worked: str = Field(default="", max_length=2000)
    slipped: str = Field(default="", max_length=2000)
    changed: str = Field(default="", max_length=2000)
    next: str = Field(default="", max_length=2000)
    reviewed: bool = False
    revision: int | None = Field(default=None, ge=1)


class EvidenceIn(GrowthInput):
    goal_id: uuid.UUID
    note: str = Field(min_length=1, max_length=2000)
    metric: str = Field(default="", max_length=80)
    value: float | None = Field(default=None, allow_inf_nan=False)
    unit: str = Field(default="", max_length=40)


class EventIn(GrowthInput):
    event: Literal[
        "active_day",
        "recommendation_seen",
        "recommendation_useful",
        "recommendation_not_useful",
        "context_ai_opened",
    ]
    date: date
    priority_ids: list[uuid.UUID] = Field(default_factory=list, max_length=3)


def validate_timezone(timezone: str) -> None:
    try:
        ZoneInfo(timezone)
    except (ZoneInfoNotFoundError, ValueError) as exc:
        raise HTTPException(422, "Choose a valid timezone") from exc


async def save_document(
    store: TableStore,
    profile: Any,
    kind: str,
    identity: Any,
    payload: dict[str, Any],
    revision: int | None,
) -> dict[str, Any]:
    service = RecordService(store)
    row = await service.get(profile, kind, identity)
    if row:
        if revision is None:
            raise HTTPException(409, "This changed on another device. Reload before saving.")
        saved = await service.update(row, payload, revision)
        if not saved:
            raise HTTPException(409, "This changed on another device. Reload before saving.")
        return saved
    if revision is not None:
        raise HTTPException(409, "This record no longer exists. Reload before saving.")
    try:
        return await service.create(profile, kind, payload, identity)
    except (IntegrityError, HTTPStatusError) as exc:
        if isinstance(exc, HTTPStatusError) and exc.response.status_code != 409:
            raise
        raise HTTPException(409, "This was saved on another device. Reload before saving.") from exc


async def owned(store: TableStore, table: str, identity: Any, profile: Any, column: str) -> Any:
    row = await store.get(table, identity)
    if not row or str(row[column]) != str(profile) or row.get("deleted_at"):
        raise HTTPException(422, "Choose one of your own goals or actions")
    return row


@router.get("")
async def snapshot(
    request: Request, principal: CurrentProfile, date: date, timezone: str = "UTC"
) -> Any:
    validate_timezone(timezone)
    return ok(
        await GrowthService(request.app.state.container.primary_store).snapshot(
            principal.profile_id, date, timezone
        )
    )


@router.put("/identity")
async def save_identity(body: IdentityIn, request: Request, principal: CurrentProfile) -> Any:
    validate_timezone(body.timezone)
    if not body.becoming.strip():
        raise HTTPException(422, "Tell Orovi who you want to become")
    identity = uuid.uuid5(principal.profile_id, "growth:identity")
    saved = await save_document(
        request.app.state.container.primary_store,
        principal.profile_id,
        "growth_identity",
        identity,
        body.model_dump(mode="json", exclude={"revision"}),
        body.revision,
    )
    await GrowthService(request.app.state.container.primary_store).record_activation(
        principal.profile_id
    )
    return ok(saved)


@router.get("/metrics")
async def metrics(
    request: Request, principal: CurrentProfile, date: date, timezone: str = "UTC"
) -> Any:
    validate_timezone(timezone)
    return ok(
        await GrowthService(request.app.state.container.primary_store).metrics(
            principal.profile_id, date, timezone
        )
    )


@router.put("/weeks/{week_start}")
async def save_plan(
    week_start: date, body: PlanIn, request: Request, principal: CurrentProfile
) -> Any:
    if week_start.weekday() != 0:
        raise HTTPException(422, "Choose the Monday starting your week")
    if len({item.id for item in body.outcomes}) != len(body.outcomes):
        raise HTTPException(422, "Weekly outcomes must have unique IDs")
    store = request.app.state.container.primary_store
    for outcome in body.outcomes:
        goal = await owned(store, "goals", outcome.goal_id, principal.profile_id, "profile_id")
        if goal["status"] not in {"active", "completed", "paused"}:
            raise HTTPException(422, "Choose an active, paused or completed goal")
        for task_id in outcome.task_ids:
            task = await owned(store, "tasks", task_id, principal.profile_id, "owner_id")
            if str(task.get("goal_id")) != str(outcome.goal_id):
                raise HTTPException(422, "An action must belong to its outcome's goal")
    identity = uuid.uuid5(principal.profile_id, f"growth:week:{week_start}")
    saved = await save_document(
        store,
        principal.profile_id,
        "growth_plans",
        identity,
        body.model_dump(mode="json", exclude={"revision"}) | {"week_start": str(week_start)},
        body.revision,
    )
    await GrowthService(store).record_activation(principal.profile_id)
    return ok(saved)


@router.post("/evidence", status_code=201)
async def save_evidence(body: EvidenceIn, request: Request, principal: CurrentProfile) -> Any:
    store = request.app.state.container.primary_store
    await owned(store, "goals", body.goal_id, principal.profile_id, "profile_id")
    if not body.note.strip():
        raise HTTPException(422, "Describe what changed")
    return ok(
        await RecordService(store).create(
            principal.profile_id, "growth_evidence", body.model_dump(mode="json")
        )
    )


@router.put("/events")
async def save_event(body: EventIn, request: Request, principal: CurrentProfile) -> Any:
    store = request.app.state.container.primary_store
    for task_id in body.priority_ids:
        await owned(store, "tasks", task_id, principal.profile_id, "owner_id")
    feedback = body.event in {"recommendation_useful", "recommendation_not_useful"}
    event_key = "recommendation_feedback" if feedback else body.event
    identity = uuid.uuid5(principal.profile_id, f"growth:event:{event_key}:{body.date}")
    service = RecordService(store)
    row = await service.get(principal.profile_id, "growth_events", identity)
    if row:
        if feedback:
            updated = await service.update(row, body.model_dump(mode="json"), row["sync_version"])
            if not updated:
                raise HTTPException(409, "Feedback changed on another device. Try again.")
            return ok(updated)
        return ok(service.serialize(row))
    try:
        return ok(
            await service.create(
                principal.profile_id, "growth_events", body.model_dump(mode="json"), identity
            )
        )
    except (IntegrityError, HTTPStatusError) as exc:
        if isinstance(exc, HTTPStatusError) and exc.response.status_code != 409:
            raise
        row = await service.get(principal.profile_id, "growth_events", identity)
        if row:
            return ok(service.serialize(row))
        raise
