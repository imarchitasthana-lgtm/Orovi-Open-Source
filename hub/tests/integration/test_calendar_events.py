"""Tests for the calendar event API (/api/v1/calendar/events)."""

import uuid

from fastapi.testclient import TestClient

from tests.conftest import create_test_token


def _body() -> dict:
    return {
        "title": "Dentist",
        "description": None,
        "start_at": "2026-09-10T14:30:00Z",
        "end_at": "2026-09-10T15:30:00Z",
        "is_all_day": False,
        "category": "appointment",
        "location": "Pearle Clinic, Main St.",
        "reminder_minutes": [30],
    }


def test_create_and_list_events(client: TestClient, auth_headers: dict) -> None:
    created = client.post("/api/v1/calendar/events", json=_body(), headers=auth_headers)
    assert created.status_code == 201
    row = created.json()["data"]
    assert row["title"] == "Dentist"
    assert row["category"] == "appointment"
    assert row["is_all_day"] is False

    listing = client.get("/api/v1/calendar/events", headers=auth_headers)
    assert listing.status_code == 200
    rows = listing.json()["data"]
    assert len(rows) == 1
    assert rows[0]["title"] == "Dentist"


def test_list_window_filters_by_start_at(client: TestClient, auth_headers: dict) -> None:
    client.post("/api/v1/calendar/events", json=_body(), headers=auth_headers)
    weekly = _body() | {
        "title": "Weekly review",
        "start_at": "2026-09-20T18:00:00Z",
        "end_at": "2026-09-20T19:00:00Z",
        "category": "project",
    }
    client.post("/api/v1/calendar/events", json=weekly, headers=auth_headers)

    window = client.get(
        "/api/v1/calendar/events",
        params={"from_at": "2026-09-09T00:00:00Z", "to_at": "2026-09-15T00:00:00Z"},
        headers=auth_headers,
    )
    assert window.status_code == 200
    titles = [r["title"] for r in window.json()["data"]]
    assert titles == ["Dentist"]


def test_update_and_delete_event(client: TestClient, auth_headers: dict) -> None:
    created = client.post("/api/v1/calendar/events", json=_body(), headers=auth_headers)
    event_id = created.json()["data"]["id"]

    patched = client.patch(
        f"/api/v1/calendar/events/{event_id}",
        json={"title": "Dentist — rescheduled", "location": None},
        headers=auth_headers,
    )
    assert patched.status_code == 200
    assert patched.json()["data"]["title"] == "Dentist — rescheduled"
    assert patched.json()["data"]["location"] is None

    deleted = client.delete(f"/api/v1/calendar/events/{event_id}", headers=auth_headers)
    assert deleted.status_code == 204

    listing = client.get("/api/v1/calendar/events", headers=auth_headers)
    assert listing.json()["data"] == []


def test_end_before_start_is_rejected(client: TestClient, auth_headers: dict) -> None:
    bad = _body() | {"end_at": "2026-09-10T13:00:00Z"}
    res = client.post("/api/v1/calendar/events", json=bad, headers=auth_headers)
    assert res.status_code == 422


def test_invalid_category_is_rejected(client: TestClient, auth_headers: dict) -> None:
    bad = _body() | {"category": "meeting"}
    res = client.post("/api/v1/calendar/events", json=bad, headers=auth_headers)
    assert res.status_code == 422


def test_events_are_scoped_to_the_caller(client: TestClient, auth_headers: dict) -> None:
    created = client.post("/api/v1/calendar/events", json=_body(), headers=auth_headers)
    event_id = created.json()["data"]["id"]

    other_headers = {"Authorization": f"Bearer {create_test_token(uuid.uuid4())}"}
    listing = client.get("/api/v1/calendar/events", headers=other_headers)
    assert listing.status_code == 200
    assert listing.json()["data"] == []

    patched = client.patch(
        f"/api/v1/calendar/events/{event_id}", json={"title": "Hijacked"}, headers=other_headers
    )
    assert patched.status_code == 404
    deleted = client.delete(f"/api/v1/calendar/events/{event_id}", headers=other_headers)
    assert deleted.status_code == 404
