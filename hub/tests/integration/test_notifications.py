"""Tests for the notification API (/api/v1/notifications)."""

import uuid

from fastapi.testclient import TestClient

from tests.conftest import create_test_token


def _body() -> dict:
    return {
        "type": "deadline",
        "title": "Biology test tomorrow",
        "body": "Finish your notes before 22:00.",
        "data": {"task_id": "00000000-0000-0000-0000-000000000001"},
    }


def test_create_and_list_notifications(client: TestClient, auth_headers: dict) -> None:
    created = client.post("/api/v1/notifications", json=_body(), headers=auth_headers)
    assert created.status_code == 201
    row = created.json()["data"]
    assert row["type"] == "deadline"
    assert row["is_read"] is False
    assert row["read_at"] is None

    listing = client.get("/api/v1/notifications", headers=auth_headers)
    assert listing.status_code == 200
    rows = listing.json()["data"]
    assert len(rows) == 1
    assert rows[0]["title"] == "Biology test tomorrow"


def test_unread_count_and_mark_read(client: TestClient, auth_headers: dict) -> None:
    client.post("/api/v1/notifications", json=_body(), headers=auth_headers)
    client.post("/api/v1/notifications", json=_body(), headers=auth_headers)

    count = client.get("/api/v1/notifications/unread-count", headers=auth_headers)
    assert count.status_code == 200
    assert count.json()["data"]["count"] == 2

    listing = client.get("/api/v1/notifications", headers=auth_headers)
    first_id = listing.json()["data"][0]["id"]
    marked = client.post(f"/api/v1/notifications/{first_id}/read", headers=auth_headers)
    assert marked.status_code == 200
    assert marked.json()["data"]["is_read"] is True

    count = client.get("/api/v1/notifications/unread-count", headers=auth_headers)
    assert count.json()["data"]["count"] == 1


def test_read_all_and_delete(client: TestClient, auth_headers: dict) -> None:
    client.post("/api/v1/notifications", json=_body(), headers=auth_headers)
    client.post("/api/v1/notifications", json=_body(), headers=auth_headers)

    all_read = client.post("/api/v1/notifications/read-all", headers=auth_headers)
    assert all_read.status_code == 200
    assert all_read.json()["data"]["updated"] == 2

    count = client.get("/api/v1/notifications/unread-count", headers=auth_headers)
    assert count.json()["data"]["count"] == 0

    listing = client.get("/api/v1/notifications", headers=auth_headers)
    rows = listing.json()["data"]
    assert len(rows) == 2
    for row in rows:
        deleted = client.delete(f"/api/v1/notifications/{row['id']}", headers=auth_headers)
        assert deleted.status_code == 204

    listing = client.get("/api/v1/notifications", headers=auth_headers)
    assert listing.json()["data"] == []


def test_notifications_are_scoped_to_the_caller(client: TestClient, auth_headers: dict) -> None:
    created = client.post("/api/v1/notifications", json=_body(), headers=auth_headers)
    notification_id = created.json()["data"]["id"]

    other_headers = {"Authorization": f"Bearer {create_test_token(uuid.uuid4())}"}
    listing = client.get("/api/v1/notifications", headers=other_headers)
    assert listing.status_code == 200
    assert listing.json()["data"] == []

    # The other caller cannot mark or delete someone else's notification.
    marked = client.post(f"/api/v1/notifications/{notification_id}/read", headers=other_headers)
    assert marked.status_code == 404
    deleted = client.delete(f"/api/v1/notifications/{notification_id}", headers=other_headers)
    assert deleted.status_code == 404


def test_invalid_type_is_rejected(client: TestClient, auth_headers: dict) -> None:
    bad = _body()
    bad["type"] = "not_a_real_type"
    res = client.post("/api/v1/notifications", json=bad, headers=auth_headers)
    assert res.status_code == 422
