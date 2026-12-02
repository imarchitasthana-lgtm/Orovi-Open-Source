"""Health endpoints — system health check + manual health entry.
Overnight shift: Zero (CTO). Manual entry is the honest first step.
Apple Health requires iOS pipeline redesign (see apple_health.py).
"""

from __future__ import annotations

import uuid
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, Field

from orovi.application.security.principal import Principal
from orovi.presentation.api.dependencies import get_current_profile

router = APIRouter(prefix="/health", tags=["health"])


class HealthEntryIn(BaseModel):
    profile_id: uuid.UUID | None = None
    household_id: uuid.UUID | None = None
    sleep_hours: float | None = Field(default=None, ge=0, le=24)
    hrv: int | None = Field(default=None, ge=0, le=1000)
    readiness: int | None = Field(default=None, ge=0, le=100)
    notes: str | None = Field(default=None, max_length=10000)
    model_config = {"extra": "forbid"}


@router.get("", status_code=status.HTTP_200_OK)
async def health_check(request: Request) -> dict[str, Any]:
    container = request.app.state.container
    return {
        "data": {
            "status": "healthy",
            "version": "1.0.0",
            "ai": {"mode": "cloud", "reachable": None, "active_model": None},
            "database": {
                "sqlite": "not_checked",
                "supabase": "configured"
                if container.settings.primary_storage == "supabase"
                else "local",
            },
            "manual_health_entries_available": True,
            "apple_health_sync_status": "requires_ios_pipeline_redesign",
            "sync": {"last_sync_at": None, "pending_count": 0},
        }
    }


def _check_scope(
    principal: Principal, profile_id: uuid.UUID | None, household_id: uuid.UUID | None
) -> None:
    """Legacy owner fields can narrow a request, never select another account."""
    if (profile_id is not None and profile_id != principal.profile_id) or (
        household_id is not None and household_id != principal.household_id
    ):
        raise HTTPException(403, "Health entries belong to the signed-in account")


def _serialize_entry(row: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": str(row["id"]),
        "profile_id": str(row["profile_id"]),
        "household_id": str(row["household_id"]),
        "recorded_at": str(row["created_at"]),
        "sleep_hours": float(row["sleep_hours"]) if row.get("sleep_hours") is not None else None,
        "hrv": row.get("hrv"),
        "readiness": row.get("readiness"),
        "notes": row.get("note"),
    }


@router.post("/entry", status_code=status.HTTP_201_CREATED)
async def create_health_entry(
    request: Request,
    body: HealthEntryIn,
    principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    """Save a manual health entry in the authenticated personal workspace."""
    _check_scope(principal, body.profile_id, body.household_id)
    if principal.household_id is None:
        raise HTTPException(409, "A workspace is required to save health entries")
    result = await request.app.state.container.primary_store.insert(
        "health_entries",
        {
            "profile_id": principal.profile_id,
            "household_id": principal.household_id,
            "sleep_hours": body.sleep_hours,
            "hrv": body.hrv,
            "readiness": body.readiness,
            "note": body.notes,
        },
    )
    return {"data": {"id": str(result["id"]), "entry": _serialize_entry(result)}}


@router.get("/entry", status_code=status.HTTP_200_OK)
async def list_health_entries(
    request: Request,
    principal: Annotated[Principal, Depends(get_current_profile)],
    profile_id: uuid.UUID | None = None,
    household_id: uuid.UUID | None = None,
) -> dict[str, Any]:
    """List only the signed-in account's manual health entries."""
    _check_scope(principal, profile_id, household_id)
    rows = await request.app.state.container.primary_store.list(
        "health_entries", filters={"profile_id": principal.profile_id}
    )
    return {"data": [_serialize_entry(dict(row)) for row in rows]}
