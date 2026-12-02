"""Checklist persistence, parent membership, and account isolation."""

import uuid

from tests.conftest import create_test_token


def make_task(client, headers, **fields):
    response = client.post(
        "/api/v1/tasks",
        headers=headers,
        json={
            "title": "Prepare launch",
            "task_type": "personal",
            **fields,
        },
    )
    assert response.status_code == 201
    return response.json()["data"]


def test_checklist_lifecycle(client, auth_headers):
    task = make_task(client, auth_headers)
    path = f"/api/v1/tasks/{task['id']}/subtasks"
    first = client.post(path, headers=auth_headers, json={"title": "Draft"})
    assert first.status_code == 201
    child = first.json()["data"]["subtasks"][0]
    second = client.post(path, headers=auth_headers, json={"title": "Review"})
    assert second.status_code == 201
    assert [s["title"] for s in second.json()["data"]["subtasks"]] == ["Draft", "Review"]
    done = client.patch(f"{path}/{child['id']}", headers=auth_headers, json={"is_completed": True})
    assert done.status_code == 200
    assert done.json()["data"]["progress_percent"] == 50
    assert done.json()["data"]["status"] == "pending"
    saved = client.get(f"/api/v1/tasks/{task['id']}", headers=auth_headers).json()["data"]
    assert saved["subtasks"][0]["is_completed"] is True
    removed = client.delete(f"{path}/{child['id']}", headers=auth_headers)
    assert removed.status_code == 200
    assert removed.json()["data"]["progress_percent"] == 0
    assert len(removed.json()["data"]["subtasks"]) == 1


def test_checklist_rejects_other_accounts_and_wrong_parent(client, auth_headers):
    task = make_task(client, auth_headers, subtasks=[{"title": "Private step"}])
    other = make_task(client, auth_headers)
    child = task["subtasks"][0]["id"]
    stranger = {"Authorization": f"Bearer {create_test_token(uuid.uuid4())}"}
    path = f"/api/v1/tasks/{task['id']}/subtasks"
    assert client.post(path, headers=stranger, json={"title": "Intrusion"}).status_code == 404
    assert (
        client.patch(f"{path}/{child}", headers=stranger, json={"is_completed": True}).status_code
        == 404
    )
    assert client.delete(f"{path}/{child}", headers=stranger).status_code == 404
    wrong = f"/api/v1/tasks/{other['id']}/subtasks/{child}"
    assert client.patch(wrong, headers=auth_headers, json={"is_completed": True}).status_code == 404
    assert client.delete(wrong, headers=auth_headers).status_code == 404
    assert client.post(path, headers=auth_headers, json={"title": ""}).status_code == 422


def test_task_dates_and_clearing_fields(client, auth_headers):
    task = make_task(
        client,
        auth_headers,
        deadline="2026-10-05T15:00:00Z",
        estimated_minutes=30,
        description="Context",
    )
    assert task["created_at"] is not None
    path = f"/api/v1/tasks/{task['id']}"
    completed = client.patch(path, headers=auth_headers, json={"status": "completed"}).json()[
        "data"
    ]
    assert completed["completed_at"] is not None
    assert completed["progress_percent"] == 100
    repeated = client.patch(path, headers=auth_headers, json={"status": "completed"}).json()["data"]
    assert repeated["completed_at"] == completed["completed_at"]
    reopened = client.patch(
        path,
        headers=auth_headers,
        json={
            "status": "pending",
            "deadline": None,
            "estimated_minutes": None,
            "description": None,
        },
    ).json()["data"]
    assert reopened["completed_at"] is None
    assert reopened["progress_percent"] == 0
    assert reopened["deadline"] is None
    assert reopened["description"] is None
    assert reopened["estimated_minutes"] is None
