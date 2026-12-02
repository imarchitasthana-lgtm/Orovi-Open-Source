"""Tests for the focus session API (POST/GET /api/v1/focus/sessions)."""

import uuid

from fastapi.testclient import TestClient

from tests.conftest import create_test_token


def _session_body(*, started: str, ended: str) -> dict:
    """A completed-session body in the shape the client records."""

    return {
        "payload": {
            "id": "fs-client-1",
            "owner_id": "user-self",
            "started_at": started,
            "state": "completed",
            "plan": {
                "task_id": None,
                "project_id": None,
                "mode": "deep_work",
                "planned_duration_minutes": 45,
                "ambient_variant": "library",
                "ambient_audio": "rain",
                "sidekick_enabled": False,
                "distraction_capture_enabled": True,
                "planned_outcome": "Finish the launch outline.",
            },
            "distractions": [
                {
                    "id": "dist-1",
                    "captured_at": started,
                    "kind": "idea",
                    "text": "Buy a second monitor.",
                    "status": "pending",
                    "promoted_to_task_id": None,
                }
            ],
            "started_running_at": started,
            "ended_running_at": ended,
            "elapsed_active_minutes": 44,
            "actual_duration_minutes": 45,
            "reflection": {
                "outcome": "Phases 1-3 outlined with dates.",
                "energy_after": "steady",
                "quality": "productive",
                "next_step_task_id": None,
                "linked_journal_entry_id": None,
            },
        },
        "started_at": started,
        "ended_at": ended,
        "planned_duration_minutes": 45,
        "actual_duration_minutes": 45,
        "task_id": None,
        "mode": "deep_work",
        "interruption_count": 1,
    }


def test_record_and_list_completed_session(client: TestClient, auth_headers: dict) -> None:
    body = _session_body(
        started="2026-08-11T09:30:00.000Z",
        ended="2026-08-11T10:15:00.000Z",
    )
    created = client.post("/api/v1/focus/sessions", json=body, headers=auth_headers)
    assert created.status_code == 201
    recorded = created.json()["data"]
    assert recorded["id"]
    assert recorded["recorded_at"]

    listing = client.get("/api/v1/focus/sessions", headers=auth_headers)
    assert listing.status_code == 200
    rows = listing.json()["data"]
    assert len(rows) == 1
    # The replayed snapshot must be the client's own record, unedited.
    session = rows[0]["session"]
    assert session["state"] == "completed"
    assert session["plan"]["mode"] == "deep_work"
    assert session["plan"]["planned_outcome"] == "Finish the launch outline."
    assert session["reflection"]["quality"] == "productive"
    assert session["distractions"][0]["text"] == "Buy a second monitor."


def test_list_is_newest_first(client: TestClient, auth_headers: dict) -> None:
    client.post(
        "/api/v1/focus/sessions",
        json=_session_body(
            started="2026-08-10T09:00:00.000Z",
            ended="2026-08-10T09:45:00.000Z",
        ),
        headers=auth_headers,
    )
    client.post(
        "/api/v1/focus/sessions",
        json=_session_body(
            started="2026-08-11T14:00:00.000Z",
            ended="2026-08-11T14:25:00.000Z",
        ),
        headers=auth_headers,
    )

    rows = client.get("/api/v1/focus/sessions", headers=auth_headers).json()["data"]
    assert len(rows) == 2
    first, second = rows[0]["session"], rows[1]["session"]
    assert first["started_at"] == "2026-08-11T14:00:00.000Z"
    assert second["started_at"] == "2026-08-10T09:00:00.000Z"


def test_sessions_are_scoped_to_the_caller(client: TestClient, auth_headers: dict) -> None:
    client.post(
        "/api/v1/focus/sessions",
        json=_session_body(
            started="2026-08-11T09:30:00.000Z",
            ended="2026-08-11T10:15:00.000Z",
        ),
        headers=auth_headers,
    )

    other_headers = {"Authorization": f"Bearer {create_test_token(uuid.uuid4())}"}
    listing = client.get("/api/v1/focus/sessions", headers=other_headers)
    assert listing.status_code == 200
    assert listing.json()["data"] == []


def test_invalid_session_body_is_rejected(client: TestClient, auth_headers: dict) -> None:
    # Negative duration must fail validation, never be stored.
    bad = _session_body(started="2026-08-11T09:30:00.000Z", ended="2026-08-11T10:15:00.000Z")
    bad["actual_duration_minutes"] = -5
    res = client.post("/api/v1/focus/sessions", json=bad, headers=auth_headers)
    assert res.status_code == 422

    listing = client.get("/api/v1/focus/sessions", headers=auth_headers)
    assert listing.json()["data"] == []
