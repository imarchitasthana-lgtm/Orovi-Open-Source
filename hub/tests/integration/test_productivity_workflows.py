import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from zoneinfo import ZoneInfo

from tests.conftest import create_test_token


def create(client, headers, **fields):
    result = client.post(
        "/api/v1/tasks", headers=headers, json={"title": "Work", "task_type": "personal", **fields}
    )
    assert result.status_code == 201, result.text
    return result.json()["data"]


def test_monthly_history_and_checklist(client, auth_headers):
    task = create(
        client,
        auth_headers,
        recurrence_freq="monthly",
        recurrence_timezone="America/New_York",
        deadline="2026-01-31T14:00:00-05:00",
        subtasks=[{"title": "Step"}],
    )
    path = f"/api/v1/tasks/{task['id']}"
    response = client.patch(path, headers=auth_headers, json={"status": "completed"})
    assert response.status_code == 200, response.text
    assert response.json()["data"]["completed_at"]
    assert client.patch(path, headers=auth_headers, json={"status": "completed"}).status_code == 200
    edited = client.patch(path, headers=auth_headers, json={"title": "Completed history edited"})
    assert edited.status_code == 200
    assert edited.json()["data"]["title"] == "Completed history edited"
    tasks = client.get("/api/v1/tasks", headers=auth_headers).json()["data"]
    assert len(tasks) == 2
    following = next(t for t in tasks if t["status"] == "pending")

    def local(t):
        return (
            datetime.fromisoformat(t["deadline"])
            .astimezone(ZoneInfo("America/New_York"))
            .strftime("%Y-%m-%d %H:%M")
        )

    assert local(following) == "2026-02-28 14:00"
    assert following["subtasks"][0]["is_completed"] is False
    # Submitting the unchanged February deadline must retain the original monthly day.
    assert (
        client.patch(
            f"/api/v1/tasks/{following['id']}",
            headers=auth_headers,
            json={
                "title": "February updated",
                "deadline": following["deadline"],
                "recurrence_timezone": "America/New_York",
            },
        ).status_code
        == 200
    )
    assert (
        client.patch(
            f"/api/v1/tasks/{following['id']}", headers=auth_headers, json={"status": "completed"}
        ).status_code
        == 200
    )
    march = next(
        t
        for t in client.get("/api/v1/tasks", headers=auth_headers).json()["data"]
        if t["status"] == "pending"
    )
    assert local(march) == "2026-03-31 14:00"


def test_concurrent_retry_and_dst(client, auth_headers):
    task = create(
        client,
        auth_headers,
        recurrence_freq="daily",
        recurrence_timezone="America/New_York",
        deadline="2026-03-07T14:00:00-05:00",
    )

    def complete(_):
        return client.patch(
            f"/api/v1/tasks/{task['id']}", headers=auth_headers, json={"status": "completed"}
        ).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        assert list(pool.map(complete, range(2))) == [200, 200]
    tasks = client.get("/api/v1/tasks", headers=auth_headers).json()["data"]
    assert len(tasks) == 2
    following = next(t for t in tasks if t["status"] == "pending")
    assert (
        datetime.fromisoformat(following["deadline"])
        .astimezone(ZoneInfo("America/New_York"))
        .strftime("%Y-%m-%d %H:%M")
        == "2026-03-08 14:00"
    )
    assert (
        client.patch(
            f"/api/v1/tasks/{following['id']}", headers=auth_headers, json={"deadline": None}
        ).status_code
        == 409
    )


def test_dependency_cycles_and_ownership(client, auth_headers):
    first, second, third = [create(client, auth_headers, title=str(i)) for i in range(3)]

    def deps(task, ids, headers=auth_headers):
        return client.put(
            f"/api/v1/tasks/{task['id']}/dependencies", headers=headers, json={"ids": ids}
        )

    assert deps(second, [first["id"]]).status_code == 200
    assert deps(third, [second["id"]]).status_code == 200
    assert deps(first, [third["id"]]).json()["error"]["code"] == "dependency_cycle"
    assert (
        client.patch(
            f"/api/v1/tasks/{second['id']}", headers=auth_headers, json={"status": "completed"}
        ).status_code
        == 409
    )
    stranger = {"Authorization": f"Bearer {create_test_token(uuid.uuid4())}"}
    private = create(client, stranger)
    assert deps(first, [private["id"]]).status_code == 409
    assert deps(first, [], stranger).status_code == 404
    assert (
        client.patch(
            f"/api/v1/tasks/{first['id']}", headers=auth_headers, json={"status": "completed"}
        ).status_code
        == 200
    )
    assert (
        client.patch(
            f"/api/v1/tasks/{second['id']}", headers=auth_headers, json={"status": "completed"}
        ).status_code
        == 200
    )
    assert deps(third, []).json()["data"]["blocked_by_ids"] == []


def test_reviews_save_and_conflict(client, auth_headers):
    path = "/api/v1/reviews/weekly/2026-09-28"
    assert client.get(path, headers=auth_headers).json()["data"]["review"] is None
    save = client.put(
        path,
        headers=auth_headers,
        json={"wins": "Finished draft", "lessons": "Take breaks", "next_priority": "Publish"},
    )
    assert save.status_code == 200, save.text
    saved = save.json()["data"]
    assert (
        client.get(path, headers=auth_headers).json()["data"]["review"]["wins"] == "Finished draft"
    )
    assert client.put(path, headers=auth_headers, json={"wins": "Stale"}).status_code == 409
    assert (
        client.put(
            path, headers=auth_headers, json={"wins": "Updated", "revision": saved["revision"]}
        ).status_code
        == 200
    )
    assert (
        client.put(
            path, headers=auth_headers, json={"wins": "Stale", "revision": saved["revision"]}
        ).status_code
        == 409
    )
    stranger = {"Authorization": f"Bearer {create_test_token(uuid.uuid4())}"}
    assert client.get(path, headers=stranger).json()["data"]["review"] is None
    assert client.get("/api/v1/reviews/weekly/2026-09-29", headers=auth_headers).status_code == 422
