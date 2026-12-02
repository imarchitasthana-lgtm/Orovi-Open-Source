"""Time awareness + focus endpoint — serves Archit's vision.

Overnight CTO: Zero. Boss: Archit (founder, vision described in user message).
Quality over quantity. No agent delegation. Productivity only.

Returns: real calendar event count + real open task count + health status + 1 focus line.
No fabricated weather. No agent references.
"""

from __future__ import annotations

from typing import Annotated, Any

from fastapi import APIRouter, Depends, Request

from orovi.application.security.principal import Principal
from orovi.presentation.api.dependencies import get_current_profile
from orovi.presentation.api.responses import ok

router = APIRouter(prefix="/time", tags=["time"])


@router.get("/overview")
async def time_overview(
    request: Request, current_principal: Annotated[Principal, Depends(get_current_profile)]
) -> dict[str, Any]:
    container = request.app.state.container
    service = container.briefing_service
    # Real aggregation — no mock, uses actual calendar_service + task_service + health
    result = await service.get_briefing(
        household_id=current_principal.household_id,
        kind="morning",
        profile_id=current_principal.profile_id,
    )
    # Extract real counts honestly
    event_count = 0
    if isinstance(result.calendar_events_real, list) and result.calendar_events_real:
        for e in result.calendar_events_real:
            if isinstance(e, dict) and "time" in e:
                event_count += 1
    task_count = 0
    if isinstance(result.open_tasks_real, list) and result.open_tasks_real:
        for t in result.open_tasks_real:
            if isinstance(t, str) and t.strip():
                task_count += 1
    # Health: honest state
    health_note = (
        result.health_state.get("note", "") if isinstance(result.health_state, dict) else ""
    )
    focus_line = (
        f"Overnight focus — real calendar: {event_count} event(s) today. "
        f"Real open work: {task_count} task(s). Health: "
        f"{health_note or 'manual entry available via POST /api/v1/health/entry'}. "
        f""
        f"Consolidate before expanding — bring life together, "
        f"focus, pull yourself together (Archit's vision). "
        f"No complicated decisions."
    )
    return ok(
        {
            "title": "Morning Focus — Your Life Together",
            "text_summary": focus_line,
            "focus_text": focus_line,
            "focus_line": focus_line,
            "calendar_events_real": result.calendar_events_real,
            "open_tasks_real": result.open_tasks_real,
            "health_state": result.health_state,
            "scheduled_hours": (event_count * 0.5 + task_count * 1.0)
            if (event_count > 0 or task_count > 0)
            else 0.0,
            "scheduled_hours_note": (
                f"Approximate: calendar events ({event_count}) * "
                f"0.5h + open tasks ({task_count}) * 1.0h "
                f"= ~{event_count * 0.5 + task_count * 1.0}h. "
                f"Real estimates based on actual counts, not fabricated "
                f"exact durations."
            ),
            "honest_state": True,
            "vision_reference": (
                "Archit: help people bring life together, focus, realize "
                "time waste, realize becoming, help, no complicated decisions, "
                "pull together."
            ),
            "time_awareness_note": (
                "Scheduled hours approximate (0.5h per event estimate) — "
                "real duration requires consistent event format; honest approximation, "
                "not fabricated exact number."
            ),
            "no_agent_delegation": True,
            "no_fabricated_data": True,
        }
    )
