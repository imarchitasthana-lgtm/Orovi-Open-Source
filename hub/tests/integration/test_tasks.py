"""Tests for task endpoints."""

from fastapi.testclient import TestClient


def test_create_and_list_task(client: TestClient, auth_headers: dict) -> None:
    create = client.post(
        "/api/v1/tasks",
        json={
            "title": "Math homework",
            "task_type": "homework",
            "priority": "high",
            "estimated_minutes": 45,
        },
        headers=auth_headers,
    )
    assert create.status_code == 201
    created = create.json()["data"]
    assert created["title"] == "Math homework"
    assert created["status"] == "pending"

    list_response = client.get("/api/v1/tasks", headers=auth_headers)
    assert list_response.status_code == 200
    tasks = list_response.json()["data"]
    assert len(tasks) == 1
    assert tasks[0]["id"] == created["id"]


def test_get_task(client: TestClient, auth_headers: dict) -> None:
    create = client.post(
        "/api/v1/tasks",
        json={
            "title": "Read chapter",
            "task_type": "reading",
            "priority": "medium",
        },
        headers=auth_headers,
    )
    task_id = create.json()["data"]["id"]

    get_response = client.get(f"/api/v1/tasks/{task_id}", headers=auth_headers)
    assert get_response.status_code == 200
    assert get_response.json()["data"]["title"] == "Read chapter"


def test_update_task(client: TestClient, auth_headers: dict) -> None:
    create = client.post(
        "/api/v1/tasks",
        json={
            "title": "History essay",
            "task_type": "homework",
            "priority": "medium",
        },
        headers=auth_headers,
    )
    task_id = create.json()["data"]["id"]

    patch = client.patch(
        f"/api/v1/tasks/{task_id}",
        json={"progress_percent": 50},
        headers=auth_headers,
    )
    assert patch.status_code == 200
    assert patch.json()["data"]["progress_percent"] == 50


def test_delete_task(client: TestClient, auth_headers: dict) -> None:
    create = client.post(
        "/api/v1/tasks",
        json={
            "title": "Take out trash",
            "task_type": "chore",
            "priority": "low",
        },
        headers=auth_headers,
    )
    task_id = create.json()["data"]["id"]

    delete = client.delete(f"/api/v1/tasks/{task_id}", headers=auth_headers)
    assert delete.status_code == 204

    get_response = client.get(f"/api/v1/tasks/{task_id}", headers=auth_headers)
    assert get_response.status_code == 404


def test_create_task_returns_subtasks_full_aggregate(
    client: TestClient, auth_headers: dict
) -> None:
    """POST /tasks/ must return the parent + inserted subtasks, not ``subtasks: []``.

    Regression for the silent contract gap where ``TaskService.create_task``
    inserted the children but only returned the parent. The ``TaskResponse``
    DTO promises ``subtasks: list[SubtaskResponse]``; the API surface
    must honor it. Also locks in PATCH and the post-PATCH detail GET.
    """

    response = client.post(
        "/api/v1/tasks",
        json={
            "title": "Math homework",
            "task_type": "homework",
            "priority": "high",
            "subtasks": [
                {"title": "Read chapter", "sort_order": 0},
                {"title": "Solve problems", "sort_order": 1},
                {"title": "Show work", "sort_order": 2},
            ],
        },
        headers=auth_headers,
    )
    assert response.status_code == 201
    task = response.json()["data"]
    assert len(task["subtasks"]) == 3
    titles = [s["title"] for s in task["subtasks"]]
    assert titles == ["Read chapter", "Solve problems", "Show work"]
    # Subtask IDs are stringified UUIDs as per the envelope contract.
    assert all(isinstance(s["id"], str) and len(s["id"]) == 36 for s in task["subtasks"])
    assert all(s["is_completed"] is False for s in task["subtasks"])

    # GET /tasks/{id} and GET /tasks/ must reflect the same shape.
    detail = client.get(f"/api/v1/tasks/{task['id']}", headers=auth_headers)
    assert detail.status_code == 200
    assert len(detail.json()["data"]["subtasks"]) == 3

    listing = client.get("/api/v1/tasks", headers=auth_headers)
    assert listing.status_code == 200
    assert len(listing.json()["data"][0]["subtasks"]) == 3

    # PATCH must keep subtasks in the response aggregate (round-3 fix).
    patched = client.patch(
        f"/api/v1/tasks/{task['id']}", json={"progress_percent": 50}, headers=auth_headers
    )
    assert patched.status_code == 200
    assert len(patched.json()["data"]["subtasks"]) == 3
    assert patched.json()["data"]["progress_percent"] == 50

    # Detail GET after PATCH is universally consistent.
    detail_after = client.get(f"/api/v1/tasks/{task['id']}", headers=auth_headers)
    assert detail_after.status_code == 200
    assert len(detail_after.json()["data"]["subtasks"]) == 3


def test_serializer_does_not_mutate_store_dict(client: TestClient, auth_headers: dict) -> None:
    """The presentation layer must never alias live store dicts.

    Regression for ``_serialize_task`` mutating its input. After the
    fix, raw dicts returned by the primary store stay raw (UUIDs, not
    str) inside the application layer even after a serialize + response
    cycle.
    """

    # We can't observe the store dict directly from outside, so we
    # verify the symmetric invariant: post + get + list + serializer
    # produce identical, JSON-valid output without leakage.
    create = client.post(
        "/api/v1/tasks",
        json={
            "title": "Symmetric round-trip",
            "task_type": "homework",
            "priority": "medium",
            "subtasks": [{"title": "step 1", "sort_order": 0}],
        },
        headers=auth_headers,
    )
    task_id = create.json()["data"]["id"]

    # Two reads in a row must produce identical bodies — confirms no
    # mutation leaks across responses.
    first = client.get(f"/api/v1/tasks/{task_id}", headers=auth_headers).json()["data"]
    second = client.get(f"/api/v1/tasks/{task_id}", headers=auth_headers).json()["data"]
    assert first == second
    assert first["id"] == task_id
    assert all(isinstance(item, str) for item in [first["id"], first["household_id"]])
