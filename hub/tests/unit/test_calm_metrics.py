"""Unit tests for ``scripts/calm_metrics.py``.

Covers the pure logic — week-window filtering, pluralisation, and the
markdown/X rendering — with a fake store so no DB is needed.
"""

from __future__ import annotations

import uuid
from datetime import UTC, date, datetime
from typing import Any

from scripts.calm_metrics import collect, render_markdown, render_x_snippet, resolve_profile


class FakeStore:
    """Minimal in-memory stand-in for the primary store."""

    def __init__(self, tables: dict[str, list[dict[str, Any]]]) -> None:
        self._tables = tables

    async def list(self, table: str, filters: dict[str, Any] | None = None) -> list[dict[str, Any]]:
        rows = self._tables.get(table, [])
        if not filters:
            return list(rows)
        return [row for row in rows if all(row.get(key) == value for key, value in filters.items())]


def _profile() -> dict[str, Any]:
    return {
        "id": uuid.uuid4(),
        "email": "ceo@orovi.local",
        "created_at": datetime(2026, 8, 1, tzinfo=UTC),
    }


def _entry(day: date, content: str = "Heavy week, but I cleared Biology.") -> dict[str, Any]:
    return {
        "id": uuid.uuid4(),
        "profile_id": _PID,
        "entry_date": day.isoformat(),
        "content": content,
    }


_PID = uuid.uuid4()


def test_resolve_profile_by_email_and_default_newest() -> None:
    older = {
        **_profile(),
        "email": "old@orovi.local",
        "created_at": datetime(2026, 7, 1, tzinfo=UTC),
    }
    newer = {
        **_profile(),
        "email": "new@orovi.local",
        "created_at": datetime(2026, 8, 1, tzinfo=UTC),
    }
    store = FakeStore({"profiles": [older, newer]})

    assert asyncio_run(resolve_profile(store, "new@orovi.local"))["email"] == "new@orovi.local"
    assert asyncio_run(resolve_profile(store, None))["email"] == "new@orovi.local"


def test_collect_counts_only_rows_inside_week_window() -> None:
    end = date(2026, 8, 17)
    store = FakeStore(
        {
            "profiles": [_profile()],
            "journal_entries": [
                _entry(date(2026, 8, 12)),  # in window
                _entry(date(2026, 8, 17)),  # in window (edge)
                _entry(date(2026, 8, 10)),  # before window
                _entry(date(2026, 8, 18)),  # after window
            ],
            "goals": [],
            "goal_milestones": [],
        }
    )

    metrics = asyncio_run(collect(store, _PID, end))

    assert metrics["journal_days"] == 2
    assert metrics["journal_entries"] == 2
    assert metrics["active_goals"] == 0


def test_collect_milestone_window_and_movement() -> None:
    end = date(2026, 8, 17)
    goal_id = uuid.uuid4()
    store = FakeStore(
        {
            "profiles": [_profile()],
            "journal_entries": [],
            "goals": [
                {
                    "id": goal_id,
                    "profile_id": _PID,
                    "title": "Biology review",
                    "is_completed": False,
                    "progress_percent": 40,
                }
            ],
            "goal_milestones": [
                {
                    "id": uuid.uuid4(),
                    "goal_id": goal_id,
                    "status": "completed",
                    "completed_at": datetime(2026, 8, 15, tzinfo=UTC),
                },
                {
                    "id": uuid.uuid4(),
                    "goal_id": goal_id,
                    "status": "completed",
                    "completed_at": datetime(2026, 8, 5, tzinfo=UTC),
                },
                {
                    "id": uuid.uuid4(),
                    "goal_id": goal_id,
                    "status": "pending",
                    "completed_at": None,
                },
            ],
        }
    )

    metrics = asyncio_run(collect(store, _PID, end))

    assert metrics["milestones_cleared"] == 1
    assert metrics["milestones_last_week"] == 1  # 2026-08-05 falls in the previous window
    assert metrics["active_goals"] == 1
    assert metrics["avg_progress"] == 40
    assert metrics["top_goal"] == "Biology review"


def test_render_markdown_and_x_snippet() -> None:
    metrics = {
        "week_start": "2026-08-11",
        "week_end": "2026-08-17",
        "journal_days": 1,
        "journal_entries": 1,
        "latest_entry": "Heavy week, but I cleared Biology.",
        "active_goals": 2,
        "completed_goals": 0,
        "avg_progress": 45,
        "top_goal": "Biology review",
        "top_goal_progress": 60,
        "milestones_cleared": 2,
        "milestones_last_week": 1,
    }

    card = render_markdown(metrics)
    assert "Calm metrics — 2026-08-11 → 2026-08-17" in card
    assert "1 day written" in card
    assert "**Milestones:** 2 cleared" in card
    assert "up 1 from last week" in card
    assert "Week in one sentence: Heavy week" in card

    snippet = render_x_snippet(metrics)
    assert "2 milestones cleared on the goals" in snippet
    assert "One small step would set the tone." in snippet


def test_x_snippet_quiet_week_and_singular() -> None:
    quiet = {
        "journal_days": 0,
        "journal_entries": 0,
        "milestones_cleared": 0,
    }
    snippet = render_x_snippet(quiet)
    assert "quiet week" in snippet
    assert "not character" in snippet

    single = {
        "journal_days": 1,
        "journal_entries": 1,
        "milestones_cleared": 1,
    }
    assert "1 day, one sentence" in render_x_snippet(single)
    assert "1 milestone cleared" in render_x_snippet(single)


def asyncio_run(coro: Any) -> Any:
    import asyncio

    return asyncio.run(coro)
