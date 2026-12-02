"""Personal accounts have no guardian access or cross-account assignment."""

import uuid

from orovi.infrastructure.storage.models_registry import TABLE_MODELS
from tests.conftest import create_test_token


def headers(identity):
    return {"Authorization": f"Bearer {create_test_token(identity)}"}


def test_personal_task_contract_and_isolation(client):
    owner, other = uuid.uuid4(), uuid.uuid4()
    created = client.post(
        "/api/v1/tasks",
        headers=headers(owner),
        json={
            "title": "My task",
            "task_type": "personal",
        },
    )
    assert created.status_code == 201
    task = created.json()["data"]
    assert "parent_notes" not in task
    assert "is_private_note" not in task
    task_url = f"/api/v1/tasks/{task['id']}"
    assert client.get(task_url, headers=headers(other)).status_code == 404
    assert client.get("/api/v1/tasks", headers=headers(other)).json()["data"] == []
    assert (
        client.patch(
            task_url, headers=headers(owner), json={"assigned_to_id": str(other)}
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/v1/tasks",
            headers=headers(owner),
            json={
                "title": "Assigned task",
                "task_type": "personal",
                "assigned_to_id": str(other),
            },
        ).status_code
        == 422
    )


def test_supervision_tables_are_not_active_stores():
    for table in (
        "screen_time_policies",
        "screen_time_unlock_rules",
        "unlock_requests",
        "emergency_overrides",
    ):
        assert table not in TABLE_MODELS


def test_legacy_shared_household_has_no_calendar_supervision(client):
    from orovi.infrastructure.database.models import Profile

    owner, other = uuid.uuid4(), uuid.uuid4()
    event = client.post(
        "/api/v1/calendar/events",
        headers=headers(owner),
        json={
            "title": "Private appointment",
            "start_at": "2026-10-12T14:00:00Z",
            "end_at": "2026-10-12T15:00:00Z",
            "category": "appointment",
        },
    )
    assert event.status_code == 201
    client.get("/api/v1/tasks", headers=headers(other))
    database = client.app.state.container.database
    with database.session() as session:
        second = session.get(Profile, other)
        second.household_id = session.get(Profile, owner).household_id
        session.commit()
    url = f"/api/v1/calendar/events/{event.json()['data']['id']}"
    assert client.get("/api/v1/calendar/events", headers=headers(other)).json()["data"] == []
    assert client.get(url, headers=headers(other)).status_code == 404
    assert client.patch(url, headers=headers(other), json={"title": "Changed"}).status_code == 404
    assert client.delete(url, headers=headers(other)).status_code == 404
    assert client.get(url, headers=headers(owner)).json()["data"]["title"] == "Private appointment"
