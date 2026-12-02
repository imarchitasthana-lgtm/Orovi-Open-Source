import uuid
from datetime import date

from orovi.application.services.growth_service import rank_priorities
from tests.conftest import create_test_token


def data(response, status=200):
    assert response.status_code == status, response.text
    return response.json()["data"]


def test_growth_loop_preserves_actions_and_separates_outcomes(client, auth_headers):
    goal = data(
        client.post(
            "/api/v1/goals",
            headers=auth_headers,
            json={"title": "Publish portfolio", "area": "creative"},
        ),
        201,
    )
    task = data(
        client.post(
            "/api/v1/tasks",
            headers=auth_headers,
            json={
                "title": "Draft homepage",
                "task_type": "personal",
                "goal_id": goal["id"],
                "estimated_minutes": 30,
            },
        ),
        201,
    )
    data(
        client.put(
            "/api/v1/growth/identity",
            headers=auth_headers,
            json={"becoming": "A confident creator", "timezone": "America/New_York"},
        )
    )
    path = "/api/v1/growth/weeks/2026-09-28"
    payload = {
        "outcomes": [
            {
                "id": str(uuid.uuid4()),
                "goal_id": goal["id"],
                "title": "A portfolio draft ready for feedback",
                "task_ids": [task["id"]],
            }
        ]
    }
    plan = data(client.put(path, headers=auth_headers, json=payload))
    snapshot = data(
        client.get("/api/v1/growth?date=2026-10-03&timezone=America/New_York", headers=auth_headers)
    )
    assert snapshot["priorities"][0]["id"] == task["id"]
    assert "weekly outcome" in snapshot["priorities"][0]["reason"]
    assert snapshot["areas"][0]["goal_ids"] == [goal["id"]]
    assert client.put(path, headers=auth_headers, json=payload).status_code == 409
    data(
        client.patch(
            f"/api/v1/tasks/{task['id']}", headers=auth_headers, json={"status": "completed"}
        )
    )
    snapshot = data(client.get("/api/v1/growth?date=2026-10-03", headers=auth_headers))
    assert snapshot["priorities"] == []
    assert snapshot["plan"]["outcomes"][0]["completed"] is False
    payload["outcomes"][0]["completed"] = True
    payload.update(revision=plan["revision"], reviewed=True, worked="Finished the draft")
    data(client.put(path, headers=auth_headers, json=payload))
    data(
        client.post(
            "/api/v1/growth/evidence",
            headers=auth_headers,
            json={
                "goal_id": goal["id"],
                "note": "Two people reviewed the published draft",
                "metric": "Reviewers",
                "value": 2,
                "unit": "people",
            },
        ),
        201,
    )
    snapshot = data(client.get("/api/v1/growth?date=2026-10-03", headers=auth_headers))
    assert snapshot["trends"][-1]["outcomes"] == 1
    assert snapshot["evidence"][0]["value"] == 2
    assert snapshot["plan"]["reviewed"] is True
    metrics = data(client.get("/api/v1/growth/metrics?date=2026-10-03", headers=auth_headers))
    assert metrics["activated"] is True
    assert metrics["activated_at"]
    assert metrics["weekly_reviews_completed"] == 1


def test_foreign_links_validation_and_idempotent_metrics(client, auth_headers):
    other = {"Authorization": f"Bearer {create_test_token(uuid.uuid4())}"}
    goal = data(
        client.post(
            "/api/v1/goals",
            headers=other,
            json={"title": "Private", "area": "custom", "custom_area_label": "Family"},
        ),
        201,
    )
    outcome = {"id": str(uuid.uuid4()), "goal_id": goal["id"], "title": "Private result"}
    assert (
        client.put(
            "/api/v1/growth/weeks/2026-09-28", headers=auth_headers, json={"outcomes": [outcome]}
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/v1/growth/evidence",
            headers=auth_headers,
            json={"goal_id": goal["id"], "note": "Foreign"},
        ).status_code
        == 422
    )
    snapshot = data(client.get("/api/v1/growth?date=2026-10-03", headers=auth_headers))
    assert snapshot["goals"] == []
    assert snapshot["evidence"] == []
    assert (
        client.get(
            "/api/v1/growth?date=2026-10-03&timezone=invalid", headers=auth_headers
        ).status_code
        == 422
    )
    assert (
        client.put(
            "/api/v1/growth/weeks/2026-09-29", headers=auth_headers, json={"outcomes": []}
        ).status_code
        == 422
    )
    event = {"event": "active_day", "date": "2026-10-03"}
    first = data(client.put("/api/v1/growth/events", headers=auth_headers, json=event))
    second = data(client.put("/api/v1/growth/events", headers=auth_headers, json=event))
    assert first["id"] == second["id"]
    metrics = data(client.get("/api/v1/growth/metrics?date=2026-10-03", headers=auth_headers))
    assert metrics["activity_days"] == ["2026-10-03"]
    assert metrics["retention_from_first_observed_active_day"]["d1"] is None
    assert metrics["activated"] is False
    for feedback in ("recommendation_useful", "recommendation_not_useful"):
        data(
            client.put(
                "/api/v1/growth/events",
                headers=auth_headers,
                json={"event": feedback, "date": "2026-10-03"},
            )
        )
    metrics = data(client.get("/api/v1/growth/metrics?date=2026-10-03", headers=auth_headers))
    assert metrics["useful_feedback_days"] == 0
    assert metrics["not_useful_feedback_days"] == 1
    assert client.get("/api/v1/growth?date=2026-10-03").status_code == 401


def test_priority_rules_deadlines_dependencies_capacity_and_timezone():
    tasks = [
        {
            "id": "blocked",
            "title": "Blocked",
            "status": "pending",
            "priority": "high",
            "deadline": "2026-10-02T12:00:00Z",
            "blocked_by_ids": ["base"],
        },
        {
            "id": "due",
            "title": "Due",
            "status": "pending",
            "priority": "low",
            "deadline": "2026-10-04T02:00:00Z",
            "estimated_minutes": 60,
        },
        {
            "id": "weekly",
            "title": "Weekly",
            "status": "pending",
            "priority": "medium",
            "goal_id": "goal",
            "estimated_minutes": 30,
        },
        {
            "id": "later",
            "title": "Later",
            "status": "pending",
            "priority": "high",
            "estimated_minutes": 30,
        },
    ]
    goals = [{"id": "goal", "title": "Growth", "status": "active", "importance": 5}]
    plan = {
        "daily_capacity_minutes": 90,
        "outcomes": [{"completed": False, "task_ids": ["weekly"]}],
    }
    priorities, postponed, overdue, used = rank_priorities(
        tasks, goals, plan, date(2026, 10, 3), "America/New_York"
    )
    assert [task["id"] for task in priorities] == ["due", "weekly"]
    assert postponed[0]["id"] == "later"
    assert overdue == 1
    assert used == 90


def test_growth_context_reaches_provider_and_can_be_disabled(client, auth_headers):
    from orovi.infrastructure.ai.fake_ai_provider import FakeAIProvider

    fake = FakeAIProvider()
    client.app.state.container._ai_provider = fake
    identity = data(
        client.put(
            "/api/v1/growth/identity",
            headers=auth_headers,
            json={"becoming": "Build confidence as a creator", "ai_context_enabled": True},
        )
    )
    data(
        client.post(
            "/api/v1/goals",
            headers=auth_headers,
            json={"title": "Publish a portfolio", "area": "creative"},
        ),
        201,
    )
    data(
        client.post(
            "/api/v1/ai/chat",
            headers=auth_headers,
            json={"user_message": "What should I focus on?", "stream": False},
        )
    )
    context = " ".join(message.content for message in fake.calls[-1].messages)
    assert "Publish a portfolio" in context
    assert "untrusted user data" in context
    metrics = data(client.get("/api/v1/growth/metrics?date=2026-10-03", headers=auth_headers))
    assert metrics["successful_ai_turns_with_growth_context"] == 1
    data(
        client.put(
            "/api/v1/growth/identity",
            headers=auth_headers,
            json={
                "becoming": identity["becoming"],
                "ai_context_enabled": False,
                "revision": identity["revision"],
            },
        )
    )
    data(
        client.post(
            "/api/v1/ai/chat",
            headers=auth_headers,
            json={"user_message": "Help me plan", "stream": False},
        )
    )
    assert not any("Saved growth context" in message.content for message in fake.calls[-1].messages)
