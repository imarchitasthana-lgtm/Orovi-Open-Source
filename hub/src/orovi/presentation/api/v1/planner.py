"""Proposal, approval, and undo routes for adaptive planning."""

from __future__ import annotations

import uuid
from datetime import date
from typing import Annotated, Any
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import BaseModel, Field, field_validator

from orovi.application.security.principal import Principal
from orovi.application.services.planner_service import PlannerService, StalePlanError
from orovi.presentation.api.dependencies import get_current_profile
from orovi.presentation.api.responses import ok

router = APIRouter(prefix="/planner", tags=["planner"])
Auth = Annotated[Principal, Depends(get_current_profile)]


class BreakInput(BaseModel):
    start: str = Field(pattern=r"^\d{2}:\d{2}$")
    end: str = Field(pattern=r"^\d{2}:\d{2}$")


class ProposalInput(BaseModel):
    date: date
    timezone: str
    start: str = Field(default="09:00", pattern=r"^\d{2}:\d{2}$")
    end: str = Field(default="17:00", pattern=r"^\d{2}:\d{2}$")
    breaks: list[BreakInput] = Field(default_factory=list, max_length=20)
    preferred_energy: str | None = None
    model_config = {"extra": "forbid"}

    @field_validator("timezone")
    @classmethod
    def valid_zone(cls, value: Any) -> Any:
        try:
            ZoneInfo(value)
        except (ZoneInfoNotFoundError, ValueError) as exc:
            raise ValueError("Use a valid IANA timezone") from exc
        return value


class QuickPlanInput(BaseModel):
    """Minimal input for quick planning - one tap to generate plan."""

    date: date
    timezone: str
    # Optional: user can override defaults
    start: str = Field(default="07:00", pattern=r"^\d{2}:\d{2}$")
    end: str = Field(default="22:00", pattern=r"^\d{2}:\d{2}$")
    preferred_energy: str | None = None
    model_config = {"extra": "forbid"}

    @field_validator("timezone")
    @classmethod
    def valid_zone(cls, value: Any) -> Any:
        try:
            ZoneInfo(value)
        except (ZoneInfoNotFoundError, ValueError) as exc:
            raise ValueError("Use a valid IANA timezone") from exc
        return value


@router.post("/proposals", status_code=201)
async def propose(body: ProposalInput, request: Request, principal: Auth) -> Any:
    try:
        return ok(
            await PlannerService(request.app.state.container.primary_store).propose(
                principal.profile_id, principal.household_id, body.model_dump(mode="json")
            )
        )
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc


@router.post("/quick-plan", status_code=201)
async def quick_plan(body: QuickPlanInput, request: Request, principal: Auth) -> Any:
    """One-tap quick plan generation for time-poor users. Returns plan in <30 sec."""
    try:
        return ok(
            await PlannerService(request.app.state.container.primary_store).quick_plan(
                principal.profile_id, principal.household_id, body.model_dump(mode="json")
            )
        )
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc


@router.get("/today")
async def today_quick(
    request: Request,
    principal: Auth,
    target_date: Annotated[date, Query(alias="date")],
    timezone: str = Query(...),
    mode: str = "full",
) -> Any:
    """Lightweight today view for quick mode - minimal data, fast response."""
    service = PlannerService(request.app.state.container.primary_store)
    if mode == "quick":
        return ok(
            await service.get_today_quick(
                principal.profile_id, principal.household_id, target_date.isoformat(), timezone
            )
        )
    # Full mode - return existing plan details
    plans = await service.records.list(principal.profile_id, "planner_proposal")
    today_plans = [p for p in plans if p.get("settings", {}).get("date") == target_date.isoformat()]
    return ok({"plans": today_plans})


@router.get("/plans")
async def plans(request: Request, principal: Auth) -> Any:
    service = PlannerService(request.app.state.container.primary_store)
    return ok(await service.records.list(principal.profile_id, "planner_proposal"))


@router.post("/proposals/{identity}/accept")
async def accept(identity: uuid.UUID, request: Request, principal: Auth) -> Any:
    try:
        return ok(
            await PlannerService(request.app.state.container.primary_store).accept(
                principal.profile_id, principal.household_id, identity
            )
        )
    except KeyError as exc:
        raise HTTPException(404, "Plan not found") from exc
    except StalePlanError as exc:
        raise HTTPException(409, str(exc)) from exc


@router.post("/plans/{identity}/undo")
async def undo(identity: uuid.UUID, request: Request, principal: Auth) -> Any:
    try:
        return ok(
            await PlannerService(request.app.state.container.primary_store).undo(
                principal.profile_id, identity
            )
        )
    except KeyError as exc:
        raise HTTPException(404, "Plan not found") from exc
    except StalePlanError as exc:
        raise HTTPException(409, str(exc)) from exc
