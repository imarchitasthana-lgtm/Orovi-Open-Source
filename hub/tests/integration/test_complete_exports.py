import uuid

from tests.conftest import create_test_token


def test_export_includes_details_without_recursive_snapshots(client, auth_headers):
    task = client.post(
        "/api/v1/tasks",
        headers=auth_headers,
        json={"title": "My task", "task_type": "personal", "subtasks": [{"title": "First step"}]},
    ).json()["data"]
    note = client.post(
        "/api/v1/records/notes",
        headers=auth_headers,
        json={"payload": {"title": "My note", "content": "Private words"}},
    ).json()["data"]
    event = client.post(
        "/api/v1/calendar/events",
        headers=auth_headers,
        json={
            "title": "My event",
            "category": "appointment",
            "start_at": "2026-10-01T12:00:00Z",
            "end_at": "2026-10-01T13:00:00Z",
        },
    )
    assert event.status_code == 201, event.text
    for _ in range(2):
        response = client.post(
            "/api/v1/privacy/exports", headers=auth_headers, json={"scope": "all", "format": "json"}
        )
        assert response.status_code == 201, response.text
        content = response.json()["data"]["content"]
        assert content["tasks"][0]["id"] == task["id"]
        assert content["subtasks"][0]["title"] == "First step"
        assert content["calendar"][0]["title"] == "My event"
        assert any(row["id"] == note["id"] for row in content["records"])
        assert not any(row["kind"] == "exports" for row in content["records"])
    other = {"Authorization": f"Bearer {create_test_token(uuid.uuid4())}"}
    response = client.post("/api/v1/privacy/exports", headers=other, json={"scope": "all"})
    assert response.json()["data"]["content"]["tasks"] == []
    assert response.json()["data"]["content"]["records"] == []


def test_scoped_task_export_keeps_subtasks(client, auth_headers):
    client.post(
        "/api/v1/tasks",
        headers=auth_headers,
        json={"title": "My task", "task_type": "personal", "subtasks": [{"title": "First step"}]},
    )
    response = client.post("/api/v1/privacy/exports", headers=auth_headers, json={"scope": "tasks"})
    assert response.status_code == 201
    assert response.json()["data"]["content"]["tasks"][0]["subtasks"][0]["title"] == "First step"


def test_deleting_all_data_removes_export_snapshots(client, auth_headers):
    client.post(
        "/api/v1/tasks", headers=auth_headers, json={"title": "Private", "task_type": "personal"}
    )
    exported = client.post("/api/v1/privacy/exports", headers=auth_headers, json={"scope": "all"})
    assert exported.status_code == 201
    assert client.get("/api/v1/privacy/exports", headers=auth_headers).json()["data"]
    deleted = client.delete("/api/v1/privacy/data/all", headers=auth_headers)
    assert deleted.status_code == 200, deleted.text
    assert client.get("/api/v1/privacy/exports", headers=auth_headers).json()["data"] == []
