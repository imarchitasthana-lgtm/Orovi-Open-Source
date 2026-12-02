"""Integration tests for ``/api/v1/agent/*`` — the Hermes routes.

The container's AI provider is swapped for a programmable
:class:`FakeAIProvider` so the planner runs without Ollama, then the
whole lifecycle is exercised over HTTP: capabilities → delegate →
approve → read the run back.
"""

from __future__ import annotations

import json
import uuid

from fastapi.testclient import TestClient

from orovi.infrastructure.ai.ai_types import ChatMessage, ChatResponse
from orovi.infrastructure.ai.fake_ai_provider import FakeAIProvider


def _plan(content: str = "Plan the week") -> str:
    return json.dumps(
        {
            "summary": "Make one task.",
            "steps": [
                {
                    "title": "Create the task",
                    "tool": "create_task",
                    "arguments": {"title": content},
                    "rationale": "The whole point.",
                }
            ],
        }
    )


def _inject_fake(client: TestClient, content: str = "Plan the week") -> FakeAIProvider:
    fake = FakeAIProvider(
        canned_response=ChatResponse(
            model="test-model",
            message=ChatMessage(role="assistant", content=_plan(content)),
        )
    )
    container = client.app.state.container
    container._ai_provider = fake  # type: ignore[attr-defined]
    container._agent_service = None  # type: ignore[attr-defined]
    _ = container.agent_service
    return fake


def test_capabilities_lists_tools(client: TestClient, auth_headers: dict[str, str]) -> None:
    _inject_fake(client)
    response = client.get("/api/v1/agent/capabilities", headers=auth_headers)
    assert response.status_code == 200, response.text
    payload = response.json()["data"]
    names = {tool["name"] for tool in payload["tools"]}
    assert {"create_task", "complete_task", "list_tasks", "append_journal", "remember"} <= names
    assert payload["model"] == client.app.state.container.settings.ai_default_active_model


def test_manual_run_waits_for_approval_then_executes(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    _inject_fake(client, "Prepare the investor update")

    created = client.post(
        "/api/v1/agent/runs",
        headers=auth_headers,
        json={"goal": "Prepare the investor update", "autonomy": "manual"},
    )
    assert created.status_code == 201, created.text
    run = created.json()["data"]
    assert run["status"] == "awaiting_approval"
    assert len(run["steps"]) == 1

    # Nothing was written yet — the run is a proposal.
    tasks_before = client.get("/api/v1/tasks", headers=auth_headers).json()["data"]
    assert tasks_before == []

    approved = client.post(f"/api/v1/agent/runs/{run['id']}/approve", headers=auth_headers)
    assert approved.status_code == 200, approved.text
    finished = approved.json()["data"]
    assert finished["status"] == "completed"
    assert finished["steps"][0]["status"] == "completed"

    tasks_after = client.get("/api/v1/tasks", headers=auth_headers).json()["data"]
    assert [t["title"] for t in tasks_after] == ["Prepare the investor update"]


def test_auto_run_executes_on_delegation(client: TestClient, auth_headers: dict[str, str]) -> None:
    _inject_fake(client, "Write the changelog")
    created = client.post(
        "/api/v1/agent/runs",
        headers=auth_headers,
        json={"goal": "Write the changelog", "autonomy": "auto"},
    )
    assert created.status_code == 201, created.text
    run = created.json()["data"]
    assert run["status"] == "completed"

    listed = client.get("/api/v1/agent/runs", headers=auth_headers).json()["data"]
    assert len(listed) == 1
    assert listed[0]["id"] == run["id"]


def test_unparseable_plan_returns_planning_error(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    fake = FakeAIProvider(
        canned_response=ChatResponse(
            model="test-model",
            message=ChatMessage(role="assistant", content="sorry, no idea"),
        )
    )
    container = client.app.state.container
    container._ai_provider = fake  # type: ignore[attr-defined]
    container._agent_service = None  # type: ignore[attr-defined]

    response = client.post(
        "/api/v1/agent/runs", headers=auth_headers, json={"goal": "do something"}
    )
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "agent_planning_failed"


def test_cancel_skips_steps(client: TestClient, auth_headers: dict[str, str]) -> None:
    _inject_fake(client)
    run = client.post(
        "/api/v1/agent/runs", headers=auth_headers, json={"goal": "Plan the week"}
    ).json()["data"]

    cancelled = client.post(f"/api/v1/agent/runs/{run['id']}/cancel", headers=auth_headers)
    assert cancelled.status_code == 200, cancelled.text
    payload = cancelled.json()["data"]
    assert payload["status"] == "cancelled"
    assert payload["steps"][0]["status"] == "skipped"


def test_unknown_run_is_404(client: TestClient, auth_headers: dict[str, str]) -> None:
    _inject_fake(client)
    response = client.get(f"/api/v1/agent/runs/{uuid.uuid4()}", headers=auth_headers)
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "agent_run_not_found"


def test_runs_require_auth(client: TestClient) -> None:
    response = client.get("/api/v1/agent/runs")
    assert response.status_code == 401
