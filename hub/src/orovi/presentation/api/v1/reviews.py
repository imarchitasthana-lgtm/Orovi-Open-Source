"""Saved weekly reflection with summaries derived from account records."""

import uuid
from datetime import UTC, date, datetime, timedelta
from typing import Annotated, Any
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import APIRouter, Depends, HTTPException, Request
from httpx import HTTPStatusError
from pydantic import BaseModel, Field
from sqlalchemy.exc import IntegrityError

from orovi.application.security.principal import Principal
from orovi.application.services.record_service import RecordService
from orovi.presentation.api.dependencies import get_current_profile
from orovi.presentation.api.responses import ok

router = APIRouter(prefix="/reviews", tags=["reviews"])


class ReviewIn(BaseModel):
    wins: str = Field(default="", max_length=10000)
    lessons: str = Field(default="", max_length=10000)
    next_priority: str = Field(default="", max_length=1000)
    next_priority_id: uuid.UUID | None = None
    revision: int | None = Field(default=None, ge=1)
    model_config = {"extra": "forbid"}


def week_bounds(start: date, timezone: str) -> Any:
    if start.weekday() != 0:
        raise HTTPException(422, "Choose the Monday that starts the review week.")
    try:
        zone = ZoneInfo(timezone)
    except (ZoneInfoNotFoundError, ValueError) as exc:
        raise HTTPException(422, "Choose a valid timezone.") from exc
    beginning = datetime.combine(start, datetime.min.time(), zone)
    return beginning, beginning + timedelta(days=7)


def review_id(owner: Any, start: Any) -> Any:
    return uuid.uuid5(owner, f"weekly-review:{start.isoformat()}")


def aware(value: Any) -> Any:
    result = (
        datetime.fromisoformat(value.replace("Z", "+00:00")) if isinstance(value, str) else value
    )
    return result.replace(tzinfo=UTC) if result.tzinfo is None else result


@router.get("/weekly/{week_start}")
async def weekly_review(
    week_start: date,
    request: Request,
    principal: Annotated[Principal, Depends(get_current_profile)],
    timezone: str = "UTC",
) -> Any:
    beginning, end = week_bounds(week_start, timezone)
    store = request.app.state.container.primary_store
    tasks = await store.list("tasks", filters={"owner_id": principal.profile_id})
    completed = [
        {"id": str(task["id"]), "title": task["title"]}
        for task in tasks
        if task["status"] == "completed"
        and task.get("completed_at")
        and beginning <= aware(task["completed_at"]) < end
    ]
    unfinished = [
        {"id": str(task["id"]), "title": task["title"]}
        for task in tasks
        if task["status"] in {"pending", "in_progress"}
        and task.get("deadline")
        and aware(task["deadline"]) < end
    ]
    entries = await store.list("journal_entries", filters={"profile_id": principal.profile_id})
    journal = [
        {
            "id": str(entry["id"]),
            "date": str(entry["entry_date"]),
            "preview": entry["content"][:240],
        }
        for entry in entries
        if str(week_start) <= str(entry["entry_date"]) < str(end.date()) and entry.get("content")
    ]
    record = await RecordService(store).get(
        principal.profile_id, "weekly_reviews", review_id(principal.profile_id, week_start)
    )
    return ok(
        {
            "week_start": str(week_start),
            "completed": completed,
            "unfinished": unfinished,
            "journal": journal,
            "review": RecordService.serialize(record) if record else None,
        }
    )


@router.put("/weekly/{week_start}")
async def save_review(
    week_start: date,
    body: ReviewIn,
    request: Request,
    principal: Annotated[Principal, Depends(get_current_profile)],
    timezone: str = "UTC",
) -> Any:
    week_bounds(week_start, timezone)
    store = request.app.state.container.primary_store
    if body.next_priority_id:
        task = await store.get("tasks", body.next_priority_id)
        if not task or str(task["owner_id"]) != str(principal.profile_id):
            raise HTTPException(422, "Choose one of your own tasks.")
    service = RecordService(store)
    identity = review_id(principal.profile_id, week_start)
    row = await service.get(principal.profile_id, "weekly_reviews", identity)
    payload = body.model_dump(mode="json", exclude={"revision"}) | {
        "week_start": str(week_start),
        "timezone": timezone,
    }
    if row:
        if body.revision is None:
            raise HTTPException(409, "This review already exists. Reload before saving.")
        saved = await service.update(row, payload, body.revision)
        if saved is None:
            raise HTTPException(409, "This review changed on another device. Reload before saving.")
    else:
        try:
            saved = await service.create(principal.profile_id, "weekly_reviews", payload, identity)
        except (IntegrityError, HTTPStatusError) as exc:
            if isinstance(exc, HTTPStatusError) and exc.response.status_code != 409:
                raise
            raise HTTPException(
                409, "This review was saved on another device. Reload before saving."
            ) from exc
    return ok(saved)
