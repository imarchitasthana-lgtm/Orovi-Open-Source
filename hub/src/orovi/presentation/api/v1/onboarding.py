"""Onboarding API endpoints — adaptive 3-step flow.

Endpoints:
- POST /api/v1/onboarding/initialize — Start onboarding with persona detection
- GET  /api/v1/onboarding/flow — Get current flow configuration
- POST /api/v1/onboarding/step/complete — Complete a step
- POST /api/v1/onboarding/step/skip — Skip a step
- POST /api/v1/onboarding/complete — Complete onboarding and get Today view
"""

from __future__ import annotations

from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, Field

from orovi.application.security.principal import Principal
from orovi.application.services.onboarding_service import (
    OnboardingMode,
    OnboardingPersona,
    OnboardingService,
)
from orovi.presentation.api.dependencies import get_current_profile
from orovi.presentation.api.responses import ok

router = APIRouter(prefix="/onboarding", tags=["onboarding"])


class InitializeRequest(BaseModel):
    """Request to initialize onboarding."""

    # Optional explicit mode override (for testing or user preference)
    mode: OnboardingMode | None = None
    # Persona detection signals
    signals: dict[str, Any] = Field(default_factory=dict)


class CompleteStepRequest(BaseModel):
    """Request to complete an onboarding step."""

    step_id: str
    data: dict[str, Any] = Field(default_factory=dict)


class SkipStepRequest(BaseModel):
    """Request to skip an onboarding step."""

    step_id: str


class FlowConfigResponse(BaseModel):
    """Onboarding flow configuration for the frontend."""

    initialized: bool
    completed: bool = False
    mode: str | None = None
    persona: str | None = None
    current_step_index: int | None = None
    total_steps: int | None = None
    current_step: dict[str, Any] | None = None
    flow_config: dict[str, Any] | None = None
    next_step_options: list[dict[str, str]] | None = None
    collected_data: dict[str, Any] | None = None
    progress_percent: int | None = None


@router.post("/initialize", status_code=status.HTTP_201_CREATED)
async def initialize_onboarding(
    request: Request,
    body: InitializeRequest,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    """Initialize adaptive onboarding for a new user.

    Detects persona from signals and selects appropriate flow mode.
    Returns the flow configuration for the frontend to render.
    """
    container = request.app.state.container
    onboarding = OnboardingService(container.primary_store)

    await onboarding.initialize_onboarding(
        profile_id=current_principal.profile_id,
        signals=body.signals,
        explicit_mode=body.mode,
    )

    flow_config = await onboarding.get_flow_config(current_principal.profile_id)
    return ok(flow_config)


@router.get("/flow")
async def get_onboarding_flow(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    """Get the current onboarding flow configuration.

    Returns the flow state, current step, and UI configuration.
    Frontend polls this to know what to render.
    """
    container = request.app.state.container
    onboarding = OnboardingService(container.primary_store)

    flow_config = await onboarding.get_flow_config(current_principal.profile_id)
    return ok(flow_config)


@router.post("/step/complete")
async def complete_onboarding_step(
    request: Request,
    body: CompleteStepRequest,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    """Complete an onboarding step with user data.

    Advances to the next step or completes onboarding if final step.
    """
    container = request.app.state.container
    onboarding = OnboardingService(container.primary_store)

    try:
        await onboarding.complete_step(
            profile_id=current_principal.profile_id,
            step_id=body.step_id,
            data=body.data,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "invalid_step", "message": str(exc)},
        ) from exc

    flow_config = await onboarding.get_flow_config(current_principal.profile_id)
    return ok(flow_config)


@router.post("/step/skip")
async def skip_onboarding_step(
    request: Request,
    body: SkipStepRequest,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    """Skip an onboarding step.

    Only allowed for skippable steps. Advances to next step or completes.
    """
    container = request.app.state.container
    onboarding = OnboardingService(container.primary_store)

    try:
        await onboarding.skip_step(
            profile_id=current_principal.profile_id,
            step_id=body.step_id,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "invalid_skip", "message": str(exc)},
        ) from exc

    flow_config = await onboarding.get_flow_config(current_principal.profile_id)
    return ok(flow_config)


@router.post("/complete")
async def complete_onboarding(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    """Complete onboarding and get immediate value (Today view).

    Marks onboarding as done and returns the dashboard data with
    the user's first task already in place.
    """
    container = request.app.state.container
    onboarding = OnboardingService(container.primary_store)

    try:
        today_view = await onboarding.complete_onboarding(current_principal.profile_id)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "onboarding_error", "message": str(exc)},
        ) from exc

    return ok(today_view)


@router.get("/personas")
async def list_personas() -> dict[str, Any]:
    """List available onboarding personas and their characteristics.

    Useful for frontend to show persona selector or for testing.
    """
    personas = [
        {
            "id": persona.value,
            "name": persona.value.replace("_", " ").title(),
            "description": _get_persona_description(persona),
            "recommended_mode": _get_recommended_mode(persona).value,
            "key_features": _get_persona_features(persona),
        }
        for persona in OnboardingPersona
    ]
    return ok({"personas": personas})


def _get_persona_description(persona: OnboardingPersona) -> str:
    descriptions = {
        OnboardingPersona.DEFAULT: "Standard onboarding with all features",
        OnboardingPersona.LOW_TECH_COMFORT: "Prefers simpler interfaces, larger text, guided help",
        OnboardingPersona.ADHD: "Needs minimal friction, voice input, auto-advance, skip buttons",
        OnboardingPersona.TIME_POOR: "Wants 5-minute setup, only essentials, auto-planning",
        OnboardingPersona.HIGH_NEUROTICISM: "Needs reassurance, guided tour, gentle guidance, no pressure",  # noqa: E501
        OnboardingPersona.CAREGIVER: "Interruption-tolerant, flexible timing, quick capture",
    }
    return descriptions.get(persona, "")


def _get_recommended_mode(persona: OnboardingPersona) -> OnboardingMode:
    modes = {
        OnboardingPersona.DEFAULT: OnboardingMode.STANDARD,
        OnboardingPersona.LOW_TECH_COMFORT: OnboardingMode.GUIDED,
        OnboardingPersona.ADHD: OnboardingMode.SIMPLIFIED,
        OnboardingPersona.TIME_POOR: OnboardingMode.MINIMAL,
        OnboardingPersona.HIGH_NEUROTICISM: OnboardingMode.GUIDED,
        OnboardingPersona.CAREGIVER: OnboardingMode.SIMPLIFIED,
    }
    return modes.get(persona, OnboardingMode.STANDARD)


def _get_persona_features(persona: OnboardingPersona) -> list[str]:
    features = {
        OnboardingPersona.DEFAULT: ["3 steps", "Progressive disclosure", "Skip options"],
        OnboardingPersona.LOW_TECH_COMFORT: [
            "Larger text",
            "Simple language",
            "Guided tooltips",
            "No jargon",
        ],
        OnboardingPersona.ADHD: [
            "Voice input",
            "Auto-advance",
            "Prominent skip",
            "Minimal decisions",
        ],
        OnboardingPersona.TIME_POOR: [
            "1-2 steps only",
            "5-minute track",
            "Auto-plan",
            "Essentials only",
        ],
        OnboardingPersona.HIGH_NEUROTICISM: [
            "Guided tour",
            "Reassuring copy",
            "No pressure",
            "Undo-friendly",
        ],
        OnboardingPersona.CAREGIVER: [
            "Pause/resume",
            "Quick capture",
            "Flexible timing",
            "Interruption-tolerant",
        ],
    }
    return features.get(persona, [])
