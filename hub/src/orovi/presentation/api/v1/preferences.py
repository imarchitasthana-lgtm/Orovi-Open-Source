"""Authenticated durable preferences; no simulated success states."""

from __future__ import annotations

import json
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field

from orovi.application.security.principal import Principal
from orovi.application.services.preference_service import PreferenceConflictError, PreferenceService
from orovi.presentation.api.dependencies import get_current_profile
from orovi.presentation.api.responses import ok

router = APIRouter(prefix="/preferences", tags=["preferences"])


class PreferencePatch(BaseModel):
    values: dict[str, Any] = Field(max_length=100)
    model_config = {"extra": "forbid"}


@router.get("")
async def read_preferences(
    request: Request, principal: Annotated[Principal, Depends(get_current_profile)]
) -> dict[str, Any]:
    return ok(
        await PreferenceService(request.app.state.container.primary_store).read(
            principal.profile_id
        )
    )


@router.patch("")
async def patch_preferences(
    body: PreferencePatch,
    request: Request,
    principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    if len(json.dumps(body.values)) > 65536 or any(len(k) > 100 for k in body.values):
        raise HTTPException(422, "Preference payload is too large")
    # Complex product state belongs in its own endpoint, not arbitrary setting keys.
    if any(k.startswith("_") for k in body.values):
        raise HTTPException(422, "Reserved preference key")
    try:
        values = await PreferenceService(request.app.state.container.primary_store).patch(
            principal.profile_id, body.values
        )
    except PreferenceConflictError as exc:
        raise HTTPException(409, str(exc)) from exc
    return ok(values)
