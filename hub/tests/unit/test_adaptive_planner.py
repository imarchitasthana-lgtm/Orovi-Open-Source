from datetime import UTC, date, datetime

import pytest

from orovi.application.services.planner_service import generate_blocks, local_instant


def task(identity, minutes, priority="medium"):
    return {
        "id": identity,
        "title": identity,
        "status": "pending",
        "estimated_minutes": minutes,
        "priority": priority,
    }


def test_planner_preserves_busy_intervals_and_reports_missing_estimates():
    start = datetime(2026, 10, 12, 9, tzinfo=UTC)
    end = start.replace(hour=12)
    result = generate_blocks(
        [task("a", 60), task("b", None), task("c", 90)],
        [(start.replace(hour=10), start.replace(hour=11))],
        start,
        end,
    )
    assert result["blocks"][0]["end_at"] == start.replace(hour=10).isoformat()
    assert {r["reason"] for r in result["unscheduled"]} == {"missing_estimate", "insufficient_time"}


def test_urgent_task_wins_and_completed_tasks_are_ignored():
    start = datetime(2026, 10, 12, 9, tzinfo=UTC)
    result = generate_blocks(
        [
            task("low", 60, "low"),
            task("urgent", 60, "urgent"),
            {**task("done", 10), "status": "completed"},
        ],
        [],
        start,
        start.replace(hour=10),
    )
    assert [block["task_id"] for block in result["blocks"]] == ["urgent"]
    assert result["unscheduled"][0]["task_id"] == "low"


def test_dst_nonexistent_and_ambiguous_hours_are_rejected():
    with pytest.raises(ValueError, match="nonexistent"):
        local_instant(date(2026, 3, 8), "02:30", "America/New_York")
    with pytest.raises(ValueError, match="ambiguous"):
        local_instant(date(2026, 11, 1), "01:30", "America/New_York")
    assert local_instant(date(2026, 10, 12), "09:00", "America/New_York").hour == 13
