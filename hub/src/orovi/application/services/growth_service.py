from __future__ import annotations

import uuid
from datetime import UTC, date, datetime, timedelta
from typing import Any
from zoneinfo import ZoneInfo

from orovi.application.services.goal_service import GoalService
from orovi.application.services.record_service import RecordService
from orovi.application.services.task_service import TaskService
from orovi.infrastructure.storage.table_store import TableStore

AREA_LABELS = {
    "health": "Fitness & wellbeing",
    "school": "School",
    "learning": "Learning",
    "career": "Work",
    "business": "Business",
    "personal_growth": "Personal",
    "creative": "Creative",
    "custom": "Other",
}


def as_datetime(value: Any) -> Any:
    if not value:
        return None
    parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    return parsed.replace(tzinfo=UTC) if parsed.tzinfo is None else parsed


def rank_priorities(tasks: Any, goals: Any, plan: Any, today: Any, timezone: str) -> Any:
    zone = ZoneInfo(timezone)
    active = {str(goal["id"]): goal for goal in goals if goal["status"] == "active"}
    outcomes = (plan or {}).get("outcomes", [])
    committed = {
        identity
        for outcome in outcomes
        if not outcome["completed"]
        for identity in outcome["task_ids"]
    }
    candidates = []
    overdue = 0
    for task in tasks:
        if task["status"] not in {"pending", "in_progress"}:
            continue
        deadline = as_datetime(task.get("deadline"))
        due = deadline.astimezone(zone).date() if deadline else None
        if due and due < today:
            overdue += 1
        if task.get("blocked_by_ids"):
            continue
        reasons = []
        score = {"high": 15, "medium": 8, "low": 0}.get(task["priority"], 0)
        if due and due <= today:
            score += 180 if due < today else 120
            reasons.append("Overdue" if due < today else "Due today")
        elif due and due <= today + timedelta(days=2):
            score += 35
            reasons.append("Due in the next two days")
        if str(task["id"]) in committed:
            score += 50
            reasons.append("Supports an accepted weekly outcome")
        goal = active.get(str(task.get("goal_id")))
        if goal:
            score += goal.get("importance", 3) * 4
            reasons.append(f"Moves {goal['title']} forward")
        if not reasons:
            reasons.append(
                f"{task['priority'].capitalize()} priority; no weekly outcome linked yet"
            )
        candidates.append(
            {
                "id": str(task["id"]),
                "title": task["title"],
                "goal_id": str(task["goal_id"]) if task.get("goal_id") else None,
                "goal_title": goal["title"] if goal else None,
                "estimated_minutes": task.get("estimated_minutes"),
                "reason": ". ".join(reasons),
                "score": score,
                "deadline": str(task["deadline"]) if deadline else None,
            }
        )
    candidates.sort(key=lambda task: (-task["score"], task["deadline"] or "9999", task["id"]))
    capacity = (plan or {}).get("daily_capacity_minutes", 90)
    selected: list[dict[str, Any]] = []
    postponed: list[dict[str, Any]] = []
    used = 0
    for task in candidates:
        estimate = task["estimated_minutes"]
        if len(selected) < 3 and (not selected or used + (estimate or 30) <= capacity):
            selected.append(task)
            used += estimate or 30
        else:
            postponed.append(task)
    return selected, postponed, overdue, used


class GrowthService:
    def __init__(self, store: TableStore) -> None:
        self.store = store
        self.records = RecordService(store)

    async def snapshot(self, profile: Any, today: date, timezone: str) -> Any:
        goals = await GoalService(self.store).list_goals(profile)
        tasks = await TaskService(self.store).list_tasks(profile)
        plans = await self.records.list(profile, "growth_plans")
        identities = await self.records.list(profile, "growth_identity")
        evidence = await self.records.list(profile, "growth_evidence")
        start = today - timedelta(days=today.weekday())
        plan = next((item for item in plans if item["week_start"] == str(start)), None)
        priorities, postponed, overdue, estimated = rank_priorities(
            tasks, goals, plan, today, timezone
        )
        zone = ZoneInfo(timezone)
        completed = [
            task for task in tasks if task["status"] == "completed" and task.get("completed_at")
        ]
        active = [goal for goal in goals if goal["status"] == "active"]
        areas: dict[str, dict[str, Any]] = {}
        for goal in goals:
            label = goal.get("custom_area_label") or "Other"
            key = f"custom:{label}" if goal["area"] == "custom" else goal["area"]
            area = areas.setdefault(
                key,
                {
                    "id": key,
                    "title": label if goal["area"] == "custom" else AREA_LABELS.get(key, key),
                    "goal_ids": [],
                    "active_goals": 0,
                },
            )
            area["goal_ids"].append(str(goal["id"]))
            area["active_goals"] += int(goal["status"] == "active")
        neglected = []
        for goal in active:
            goal_id = str(goal["id"])
            recent = any(
                str(task.get("goal_id")) == goal_id
                and today - timedelta(days=6)
                <= as_datetime(task["completed_at"]).astimezone(zone).date()
                <= today
                for task in completed
            )
            recent = recent or any(
                item["goal_id"] == goal_id
                and today - timedelta(days=6)
                <= as_datetime(item["created_at"]).astimezone(zone).date()
                <= today
                for item in evidence
            )
            if not recent:
                neglected.append({"id": goal_id, "title": goal["title"]})
        capacity = (plan or {}).get("daily_capacity_minutes", 90)
        warnings = []
        if estimated > capacity:
            warnings.append(
                "Your first priority exceeds your daily capacity. "
                "Break it into a smaller next step."
            )
        if any(task["estimated_minutes"] is None for task in priorities):
            warnings.append(
                "Some actions have no time estimate; capacity uses 30 minutes for each. "
                "Add estimates for a better plan."
            )
        if len((plan or {}).get("outcomes", [])) > 3:
            warnings.append(
                "More than three weekly outcomes may divide your attention. "
                "Consider postponing one."
            )
        if any(
            task.get("deadline") and as_datetime(task["deadline"]).astimezone(zone).date() <= today
            for task in postponed
        ):
            warnings.append(
                "Some actions due today or overdue do not fit. "
                "Review deadlines or reduce scope before postponing them."
            )
        trends = []
        for offset in range(5, -1, -1):
            beginning = start - timedelta(weeks=offset)
            end = beginning + timedelta(days=7)
            week_plans = [item for item in plans if item["week_start"] == str(beginning)]
            trends.append(
                {
                    "week_start": str(beginning),
                    "actions": sum(
                        beginning <= as_datetime(task["completed_at"]).astimezone(zone).date() < end
                        for task in completed
                    ),
                    "outcomes": sum(
                        outcome["completed"] for item in week_plans for outcome in item["outcomes"]
                    ),
                    "evidence": sum(
                        beginning <= as_datetime(item["created_at"]).astimezone(zone).date() < end
                        for item in evidence
                    ),
                }
            )
        return {
            "date": str(today),
            "timezone": timezone,
            "week_start": str(start),
            "identity": identities[0] if identities else None,
            "areas": list(areas.values()),
            "goals": [
                {
                    "id": str(goal["id"]),
                    "title": goal["title"],
                    "area": goal["area"],
                    "custom_area_label": goal.get("custom_area_label"),
                    "status": goal["status"],
                    "progress_percent": goal.get("progress_percent", 0),
                    "importance": goal.get("importance", 3),
                    "milestones": [
                        {"id": str(item["id"]), "title": item["title"], "status": item["status"]}
                        for item in goal.get("milestones", [])
                    ],
                }
                for goal in goals
            ],
            "tasks": [
                {
                    "id": str(task["id"]),
                    "title": task["title"],
                    "status": task["status"],
                    "goal_id": str(task["goal_id"]) if task.get("goal_id") else None,
                }
                for task in tasks
            ],
            "plan": plan,
            "priorities": priorities,
            "postponed": postponed[:5],
            "overdue": overdue,
            "neglected": neglected,
            "warnings": warnings,
            "estimated_minutes": estimated,
            "trends": trends,
            "evidence": sorted(evidence, key=lambda item: item["created_at"], reverse=True)[:30],
            "recommendation": (
                f"Start with {priorities[0]['title']}. {priorities[0]['reason']}."
                if priorities
                else "No unblocked actions are ready. Review your progress or choose a next step."
                if any(goal["status"] == "active" for goal in goals)
                else "Choose an active goal, accept a weekly outcome, and add one next action."
            ),
            "context_sources": [
                {"kind": "goals", "status": "available"},
                {"kind": "tasks", "status": "available"},
                {"kind": "weekly_plan", "status": "available" if plan else "missing"},
                {"kind": "calendar", "status": "not_used"},
                {"kind": "health", "status": "not_connected"},
            ],
        }

    async def ai_context(self, profile: Any) -> Any:
        import json

        identities = await self.records.list(profile, "growth_identity")
        if not identities or not identities[0].get("ai_context_enabled", True):
            return None
        timezone = identities[0].get("timezone", "UTC") if identities else "UTC"
        snapshot = await self.snapshot(profile, datetime.now(ZoneInfo(timezone)).date(), timezone)
        context = {
            "as_of": snapshot["date"],
            "becoming": identities[0]["becoming"][:200],
            "constraints": identities[0].get("constraints", "")[:200],
            "priorities": [
                {"title": item["title"][:120], "reason": item["reason"][:180]}
                for item in snapshot["priorities"]
            ],
            "weekly_outcomes": [
                {"title": item["title"][:120], "completed": item["completed"]}
                for item in (snapshot["plan"] or {}).get("outcomes", [])
            ][:3],
            "goals": [
                {
                    "title": item["title"][:120],
                    "area": item["area"],
                    "progress": item["progress_percent"],
                }
                for item in snapshot["goals"]
                if item["status"] == "active"
            ][:6],
            "recent_evidence": [item["note"][:180] for item in snapshot["evidence"][:3]],
            "missing_sources": ["calendar", "health", "school/work integrations"],
        }
        while len(json.dumps(context)) > 2350:
            if context["recent_evidence"]:
                context["recent_evidence"].pop()
            elif context["goals"]:
                context["goals"].pop()
            else:
                context["weekly_outcomes"].pop()
        return json.dumps(context)

    async def record_ai_use(self, profile: Any) -> None:
        identities = await self.records.list(profile, "growth_identity")
        if identities and identities[0].get("ai_context_enabled", True):
            await self.records.create(profile, "growth_ai_turns", {"has_growth_context": True})

    async def record_activation(self, profile: Any) -> None:
        from httpx import HTTPStatusError
        from sqlalchemy.exc import IntegrityError

        identity = uuid.uuid5(profile, "growth:activation")
        if await self.records.get(profile, "growth_activations", identity):
            return
        identities = await self.records.list(profile, "growth_identity")
        plans = await self.records.list(profile, "growth_plans")
        if identities and any(plan["outcomes"] for plan in plans):
            try:
                await self.records.create(
                    profile,
                    "growth_activations",
                    {"completed_first_graph_and_week": True},
                    identity,
                )
            except (IntegrityError, HTTPStatusError) as exc:
                if isinstance(exc, HTTPStatusError) and exc.response.status_code != 409:
                    raise

    async def metrics(self, profile: Any, today: Any, timezone: str) -> Any:
        snapshot = await self.snapshot(profile, today, timezone)
        events = await self.records.list(profile, "growth_events")
        plans = await self.records.list(profile, "growth_plans")
        ai_turns = await self.records.list(profile, "growth_ai_turns")
        activations = await self.records.list(profile, "growth_activations")
        activity = sorted({item["date"] for item in events if item["event"] == "active_day"})
        seen = [item for item in events if item["event"] == "recommendation_seen"]
        completed = {item["id"] for item in snapshot["tasks"] if item["status"] == "completed"}
        recommended = [identity for item in seen for identity in item["priority_ids"]]
        beginning = date.fromisoformat(activity[0]) if activity else None
        retention = {}
        for days in (1, 7, 30):
            target = beginning + timedelta(days=days) if beginning else None
            retention[f"d{days}"] = (
                (str(target) in activity) if target and target <= today else None
            )
        first_value = min((as_datetime(item["created_at"]) for item in seen), default=None)
        identity_created = (
            as_datetime(snapshot["identity"]["created_at"]) if snapshot["identity"] else None
        )
        return {
            "scope": "current_account",
            "active_goals": sum(item["status"] == "active" for item in snapshot["goals"]),
            "activated": bool(activations),
            "activated_at": activations[0]["created_at"] if activations else None,
            "activity_days": activity,
            "retention_from_first_observed_active_day": retention,
            "active_in_last_seven_days": any(
                today - timedelta(days=6) <= date.fromisoformat(day) <= today for day in activity
            ),
            "seconds_setup_to_first_recommendation_view": max(
                0, (first_value - identity_created).total_seconds()
            )
            if first_value and identity_created
            else None,
            "weekly_plans": len(plans),
            "weekly_reviews_completed": sum(item["reviewed"] for item in plans),
            "recommended_priority_appearances": len(recommended),
            "recommended_priority_appearances_now_completed": sum(
                identity in completed for identity in recommended
            ),
            "useful_feedback_days": sum(
                item["event"] == "recommendation_useful" for item in events
            ),
            "not_useful_feedback_days": sum(
                item["event"] == "recommendation_not_useful" for item in events
            ),
            "successful_ai_turns_with_growth_context": len(ai_turns),
            "completed_goals": sum(item["status"] == "completed" for item in snapshot["goals"]),
            "completed_milestones": sum(
                item["status"] == "completed"
                for goal in snapshot["goals"]
                for item in goal["milestones"]
            ),
        }
