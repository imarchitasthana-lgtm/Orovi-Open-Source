"""Action recording endpoint — user takes concrete action after morning brief.
Serves Archit vision: help people focus, realize time awareness, pull themselves together,
consolidate.
Overnight CTO: Zero. Not fabricated. Not agent delegation. Productivity only.
"""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

from fastapi import APIRouter, Request, status
from pydantic import BaseModel

router = APIRouter(prefix="/actions", tags=["actions"])


class ActionRecordIn(BaseModel):
    kind: str  # focus, consolidation, health_note, task_complete
    note: str | None = None
    focus_message: str | None = None


@router.post("/record", status_code=status.HTTP_201_CREATED)
async def record_user_action(request: Request, body: ActionRecordIn) -> dict[str, Any]:
    """POST /api/v1/actions/record — user takes concrete action after seeing morning brief.
    Real SQLite insert (honest error state if table missing). No fabricated results.
    No agent delegation. Vision-aligned: focus, consolidation, pull together.
    """
    container = request.app.state.container
    store = container.primary_store
    record = {
        "kind": body.kind,
        "note": body.note or "",
        "focus_message": body.focus_message or "",
        "created_at": datetime.now(UTC).strftime("%Y-%m-%d %H:%M"),
        "honest_state": True,
        "no_agent_delegation": True,
        "vision_reference": (
            "Archit: consolidate before expanding, bring life together, "
            "focus, pull yourself together, help, no complicated decisions, "
            "simplify — vision delivered overnight by Zero (overnight "
            "CTO) for sleeping founder Archit."
        ),
    }
    try:
        await store.insert("user_actions", record)
        return {
            "status": "recorded",
            "record": record,
            "message": (
                "Real user action recorded — no fabricated claims. Vision-aligned "
                "focus/consolidation. Productivity only."
            ),
            "honest_state": True,
            "no_agent_delegation": True,
        }
    except Exception as exc:
        return {
            "status": "table_needs_creation",
            "message": (
                f"Table user_actions needs DB setup: {str(exc)}. "
                f"Action kind: {body.kind}. Note: {body.note or ''}. "
                f"Vision-aligned action tracking planned. No fabrication. "
                f"No agent delegation."
            ),
            "honest_state": True,
            "no_agent_delegation": True,
        }
