"""Focus session endpoints — /api/v1/focus.

The hub stores completed focus sessions so the user's history is real
and durable across devices. See :class:`FocusService` and
``docs/focus/`` for the product rules this persists.
"""

from __future__ import annotations

from typing import Annotated, Any

from fastapi import APIRouter, Depends, Query, Request, status

from orovi.application.dto.focus_dto import (
    FocusSessionIn,
    FocusSessionOut,
    FocusSessionRecordedOut,
)
from orovi.application.security.principal import Principal
from orovi.application.services.focus_service import FocusService
from orovi.presentation.api.dependencies import get_current_profile
from orovi.presentation.api.responses import ok

router = APIRouter(prefix="/focus", tags=["focus"])


@router.post("/sessions", status_code=status.HTTP_201_CREATED)
async def record_completed_session(
    request: Request,
    body: FocusSessionIn,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    """Persist one completed session for the caller."""

    container = request.app.state.container
    service = FocusService(container.primary_store)
    row = await service.record_completed(current_principal.profile_id, body)
    out = FocusSessionRecordedOut(id=row["id"], recorded_at=row["created_at"])
    return ok(out.model_dump(mode="json"))


@router.get("/sessions")
async def list_completed_sessions(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
) -> dict[str, Any]:
    """List the caller's completed sessions, newest first."""

    container = request.app.state.container
    service = FocusService(container.primary_store)
    rows = await service.list_completed(current_principal.profile_id, limit=limit)
    return ok(
        [
            FocusSessionOut(
                id=row["id"],
                recorded_at=row["recorded_at"],
                session=row["session"],
            ).model_dump(mode="json")
            for row in rows
        ]
    )
