"""Render the weekly "calm metrics" card from real product data.

The data hook behind `docs/calm-metrics-series.md`: each Sunday this
script reads the local SQLite DB directly (no server needed) and prints
a markdown card plus the X-ready "week in one sentence" snippet. Numbers
are the author's own (or a clearly labelled demo account) — never a real
user's data.

Usage (from hub/):

    .venv/bin/python -m scripts.calm_metrics
    .venv/bin/python -m scripts.calm_metrics --week-end 2026-08-17
    .venv/bin/python -m scripts.calm_metrics --profile ceo@orovi.local --json
"""

from __future__ import annotations

import argparse
import asyncio
import json
import sys
from datetime import UTC, date, datetime, timedelta
from typing import Any, cast

from orovi.config import get_settings
from orovi.di.container import Container

WEEK_DAYS = 7


def _as_date(value: Any) -> date | None:
    if value is None:
        return None
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    text = str(value)
    try:
        return date.fromisoformat(text[:10])
    except ValueError:
        return None


def _as_dt(value: Any) -> datetime | None:
    if value is None:
        return None
    if isinstance(value, datetime):
        return value
    text = str(value)
    try:
        return datetime.fromisoformat(text)
    except ValueError:
        return None


async def resolve_profile(store: Any, profile_arg: str | None) -> dict[str, Any] | None:
    profiles: list[dict[str, Any]] = cast(
        list[dict[str, Any]], await store.list("profiles")
    )
    if not profiles:
        return None
    if profile_arg:
        for profile in profiles:
            if profile_arg.lower() in (
                str(profile.get("id")).lower(),
                str(profile.get("email") or "").lower(),
            ):
                return profile
        print(f"calm_metrics: no profile matches {profile_arg!r}", file=sys.stderr)
        return None
    # Default: the most recently created profile (the demo/owner account).
    profiles.sort(key=lambda p: str(p.get("created_at") or ""), reverse=True)
    return profiles[0]


async def collect(store: Any, profile_id: Any, week_end: date) -> dict[str, Any]:
    window_start = week_end - timedelta(days=WEEK_DAYS - 1)
    prev_end = window_start - timedelta(days=1)
    prev_start = prev_end - timedelta(days=WEEK_DAYS - 1)

    # --- Journal -----------------------------------------------------
    journal_rows = await store.list(
        "journal_entries", filters={"profile_id": profile_id}
    )
    journal_days: set[str] = set()
    entries_this_week = 0
    latest_entry: dict[str, Any] | None = None
    for row in journal_rows:
        ed = _as_date(row.get("entry_date"))
        if ed is None:
            continue
        if window_start <= ed <= week_end:
            entries_this_week += 1
            journal_days.add(ed.isoformat())
            if latest_entry is None:
                latest_entry = row
            else:
                latest_ed = _as_date(latest_entry.get("entry_date"))
                if latest_ed is None or ed > latest_ed:
                    latest_entry = row

    # --- Goals -------------------------------------------------------
    goal_rows = await store.list("goals", filters={"profile_id": profile_id})
    milestone_rows = await store.list("goal_milestones")
    active_goals = [g for g in goal_rows if not g.get("is_completed")]
    completed_goals = [g for g in goal_rows if g.get("is_completed")]
    progress_values = [
        int(g.get("progress_percent") or 0) for g in active_goals
    ]
    avg_progress = (
        round(sum(progress_values) / len(progress_values)) if progress_values else 0
    )
    top_goal = (
        max(active_goals, key=lambda g: int(g.get("progress_percent") or 0))
        if active_goals
        else None
    )

    goal_ids = {g["id"] for g in goal_rows}
    cleared_this_week = 0
    cleared_last_week = 0
    for m in milestone_rows:
        if m.get("goal_id") not in goal_ids:
            continue
        if m.get("status") != "completed":
            continue
        completed = _as_dt(m.get("completed_at"))
        if completed is None:
            continue
        completed_day = completed.astimezone(UTC).date()
        if window_start <= completed_day <= week_end:
            cleared_this_week += 1
        elif prev_start <= completed_day <= prev_end:
            cleared_last_week += 1

    return {
        "week_end": week_end.isoformat(),
        "week_start": window_start.isoformat(),
        "journal_days": len(journal_days),
        "journal_entries": entries_this_week,
        "latest_entry": (latest_entry.get("content") or "")[:200] if latest_entry else "",
        "active_goals": len(active_goals),
        "completed_goals": len(completed_goals),
        "avg_progress": avg_progress,
        "top_goal": top_goal.get("title") if top_goal else None,
        "top_goal_progress": int(top_goal.get("progress_percent") or 0) if top_goal else 0,
        "milestones_cleared": cleared_this_week,
        "milestones_last_week": cleared_last_week,
    }


def render_markdown(m: dict[str, Any]) -> str:
    movement = m["milestones_cleared"] - m["milestones_last_week"]
    move_text = (
        f"up {movement} from last week" if movement > 0
        else "same as last week" if movement == 0
        else f"down {-movement} from last week"
    )
    lines = [
        f"## Calm metrics — {m['week_start']} → {m['week_end']}",
        "",
        f"- **Journal:** {m['journal_days']} day"
        f"{'s' if m['journal_days'] != 1 else ''} written · "
        f"{m['journal_entries']} entr{'y' if m['journal_entries'] == 1 else 'ies'}",
        f"- **Goals:** {m['active_goals']} active · "
        f"{m['completed_goals']} completed · avg {m['avg_progress']}%",
        f"- **Milestones:** {m['milestones_cleared']} cleared "
        f"this week ({move_text})",
    ]
    if m["top_goal"]:
        lines.append(
            f"- **Biggest mover:** \"{m['top_goal']}\" at {m['top_goal_progress']}%"
        )
    if m["latest_entry"]:
        one_line = " ".join(m["latest_entry"].split())[:120]
        lines += [
            "",
            "> Week in one sentence: " + one_line,
        ]
    return "\n".join(lines)


def render_x_snippet(m: dict[str, Any]) -> str:
    """The W1-style post, grounded in the real week's data."""
    journal_part = (
        f"{m['journal_days']} day"
        f"{'s' if m['journal_days'] != 1 else ''}, one sentence at a time."
        if m["journal_days"]
        else "A quiet week — and that's data, not failure."
    )
    goal_part = (
        f"{m['milestones_cleared']} milestone"
        f"{'s' if m['milestones_cleared'] != 1 else ''} cleared on the goals."
        if m["milestones_cleared"]
        else "No milestones cleared — the week was load, not character."
    )
    return (
        f"{journal_part} {goal_part} "
        "One small step would set the tone."
    )


async def main() -> int:
    parser = argparse.ArgumentParser(description="Render the weekly calm-metrics card")
    parser.add_argument("--week-end", type=date.fromisoformat, default=date.today())
    parser.add_argument(
        "--profile", default=None, help="profile email or UUID (default: newest profile)"
    )
    parser.add_argument("--json", action="store_true", help="emit raw numbers as JSON")
    args = parser.parse_args()

    settings = get_settings()
    container = Container(settings)
    store = container.primary_store

    profile = await resolve_profile(store, args.profile)
    if profile is None:
        print("calm_metrics: no profiles found — nothing to render.", file=sys.stderr)
        return 1

    metrics = await collect(store, profile["id"], args.week_end)

    if args.json:
        print(json.dumps(metrics, indent=2, ensure_ascii=False))
    else:
        print(render_markdown(metrics))
        print()
        print("--- X-ready snippet ---")
        print(render_x_snippet(metrics))
    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
