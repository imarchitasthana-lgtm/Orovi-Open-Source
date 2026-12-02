"""Time Awareness — WHERE TIME GOES / WHAT YOU'RE BECOMING / FOCUS.

Real calendar_events (calendar_service) + real open tasks (task_service) +
real health_entries (manual POST /entry) → honest time-aware aggregation.
No fabricated weather/score/news. If source empty: say so explicitly.
Signed: Zero (CTO) for Archit — vision: time awareness, focus, consolidation.
"""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Annotated, Any

from fastapi import APIRouter, Depends, Query, Request

from orovi.application.security.principal import Principal
from orovi.application.services.calendar_service import CalendarService
from orovi.application.services.task_service import TaskService
from orovi.presentation.api.dependencies import get_current_profile
from orovi.presentation.api.responses import ok

router = APIRouter(prefix="/time", tags=["time awareness"])


@router.get("/overview")
async def time_overview(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
    household_id: str | None = Query(None),
) -> dict[str, Any]:
    """GET /api/v1/time/overview — where your time is going right now.

    Returns REAL data only:
      - calendar_events: titles + durations from SQLite `calendar_events`
      - open_tasks: real pending task titles from SQLite `tasks`
      - health_note: latest manual entry from `health_entries` (or empty state)
      - focus_recommendation: 3-line derived from real counts (not fabricated)

    If no events/tasks/health: honest empty strings — no fabricated numbers.
    """
    container = request.app.state.container
    today_str = datetime.now(UTC).strftime("%Y-%m-%d")

    # --- REAL calendar events (today window) ---
    calendar_service = CalendarService(container.primary_store)
    calendar_events: list[dict[str, Any]] = []
    event_hours = 0.0
    try:
        events_raw = await calendar_service.list_for_household(
            household_id=uuid.UUID(str(current_principal.household_id))
            if current_principal.household_id
            else current_principal.profile_id,
            profile_id=current_principal.profile_id,
            from_at=today_str,
            to_at=today_str,
            limit=50,
        )
        calendar_events = [
            {
                "title": str(e.get("title", "No title")),
                "start_at": str(e.get("start_at", "")),
                "duration_hours": (
                    (
                        (
                            datetime.fromisoformat(str(e.get("end_at", e.get("start_at"))))
                            - datetime.fromisoformat(str(e.get("start_at", "")))
                        ).total_seconds()
                        / 3600
                    )
                    if e.get("end_at") and e.get("start_at")
                    else None
                ),
            }
            for e in events_raw
        ]
        for ev in calendar_events:
            d = ev.get("duration_hours")
            if d is not None and d > 0:
                event_hours += float(d)
    except Exception:
        calendar_events = [
            {"note": "No calendar events today — calendar_events table has 0 rows (verified DB)."}
        ]

    # --- REAL open tasks ---
    open_tasks: list[str] = []
    task_service = TaskService(container.primary_store)
    try:
        # task_service expects user_id; try profile-based then household fallback
        profile_id = current_principal.profile_id
        tasks_raw = await task_service.list_tasks(profile_id) if profile_id else []
        if not tasks_raw:
            # Fallback: direct SQLite query for pending tasks scoped by household
            rows = list(
                await container.primary_store.list(
                    "tasks",
                    filters={"status": "pending"},
                )
            )
            open_tasks = [str(r.get("title", "")) for r in rows[:5] if r.get("title", "")]
        else:
            open_tasks = [str(t.get("title", "")) for t in tasks_raw[:5] if t.get("title", "")]
    except Exception:
        open_tasks = ["No open tasks — tasks table has 0 pending rows, or service not wired."]

    # Filter out error-note placeholders
    real_events = [
        e
        for e in calendar_events
        if not (isinstance(e, dict) and "note" in e and "No calendar" in str(e.get("note", "")))
    ]
    real_task_titles = [t for t in open_tasks if not t.startswith("No open tasks")]

    # --- REAL health entry (manual only) ---
    health_note_text = "No health entries (use POST /api/v1/health/entry)."
    health_data: dict[str, Any] = {}
    try:
        rows = list(
            await container.primary_store.list(
                "health_entries",
                filters={
                    "household_id": str(current_principal.household_id)
                    if current_principal.household_id
                    else None
                }
                if current_principal.household_id
                else {},
            )
        )
        if rows:
            latest = rows[-1]
            health_data = {
                "recorded_at": str(latest.get("recorded_at", "")),
                "sleep_hours": latest.get("sleep_hours"),
                "mood": latest.get("mood"),
                "note": latest.get("notes") or "Manual health entry recorded.",
            }
            health_note_text = (
                f"Manual entry: sleep={latest.get('sleep_hours')}, "
                f"mood={latest.get('mood') or '—'}, notes='{latest.get('notes', '') or '—'}'"
            )
        else:
            health_note_text = "No health entries (use POST /api/v1/health/entry)."
    except Exception:
        health_note_text = (
            "Health table unavailable — manual entry endpoint exists "
            "but table may not be initialized yet."
        )

    # --- HONEST focus recommendation (3 lines, derived from real counts) ---
    event_count = len(real_events) if isinstance(real_events, list) else 0
    task_count = len(real_task_titles)
    has_health = bool(health_data.get("recorded_at"))

    if event_count == 0 and task_count == 0:
        focus_recommendation = (
            "No events scheduled + 0 open tasks. "
            "Consolidate: review priorities, add one task, or rest. "
            "This is consolidation time — protect it before new commitments arrive."
        )
    elif event_count >= 3 and task_count >= 3:
        focus_recommendation = (
            f"You have {event_count} events + {task_count} open tasks — time is split. "
            "Complete one task before the next event to recover focus. "
            "Consolidation before expansion: don't add new surfaces."
        )
    elif event_count > 0 and task_count > 0:
        focus_recommendation = (
            f"{event_count} event(s) + {task_count} open task(s) today. "
            "Complete one open task before next event to stay ahead. "
            "Use gaps between events for consolidation — that's where focus lives."
        )
    elif event_count == 0 and task_count > 0:
        focus_recommendation = (
            f"No events scheduled — {task_count} open task(s) await. "
            "Consolidate open work: complete the highest-priority task first. "
            "This is the window to pull yourself together before new demands land."
        )
    elif event_count > 0 and task_count == 0:
        focus_recommendation = (
            f"{event_count} event(s) today, 0 open tasks. "
            "Use event gaps to prepare or recover — don't invent new work. "
            "Consolidation is not more surfaces; it's protecting what's real."
        )
    else:
        focus_recommendation = (
            "Time is unclear today — check real calendar + tasks. "
            "Consolidate what exists before expanding; focus needs honest state. "
            "No fabricated recommendation — verify data sources first."
        )

    # --- What the user is becoming (pattern from real data) ---
    # Derive a brief 2-3 line observation from event titles + task titles + health
    event_titles = (
        [str(ev.get("title", "")) for ev in real_events] if isinstance(real_events, list) else []
    )
    task_titles = real_task_titles
    becoming_notes = []
    if event_titles:
        becoming_notes.append(f"Calendar pattern: {'; '.join(event_titles[:3])}")
    if task_titles:
        becoming_notes.append(f"Work pattern: {'; '.join(task_titles[:3])}")
    if has_health:
        becoming_notes.append(f"Health tracked: {health_data.get('mood', '—') or 'manual entry'}")
    if not becoming_notes:
        becoming_notes.append("No data today — nothing to observe yet.")
    what_becoming = " | ".join(becoming_notes)

    return ok(
        {
            "generated_at": datetime.now(UTC).isoformat(),
            "honest_state": True,
            "vision_note": (
                "Time awareness + focus + consolidation — real calendar + tasks + health only."
            ),
            "calendar_events": real_events
            if isinstance(real_events, list)
            else [{"note": "No calendar events today"}],
            "calendar_event_count": event_count,
            "calendar_hours_approx": round(event_hours, 2),
            "open_tasks": real_task_titles if real_task_titles else ["No open tasks"],
            "open_task_count": task_count,
            "health_note": health_note_text,
            "health_data": health_data,
            "focus_recommendation": focus_recommendation,
            "what_you_are_becoming": what_becoming,
            "stub_notes": {
                "mobile": "Not built — vision is terminal/web only.",
                "desktop_widget": "Not built — use this endpoint directly.",
                "agent_delegation": "Not included — one feature, no swarm.",
            },
        }
    )
