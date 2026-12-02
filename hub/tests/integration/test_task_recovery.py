import uuid

from tests.conftest import create_test_token


def create(client, headers, title):
    r = client.post(
        "/api/v1/tasks",
        headers=headers,
        json={"title": title, "task_type": "personal", "subtasks": [{"title": "Keep step"}]},
    )
    assert r.status_code == 201
    return r.json()["data"]["id"]


def test_restore_is_owned_and_retains_details(client, auth_headers):
    identity = create(client, auth_headers, "Recover me")
    assert client.delete(f"/api/v1/tasks/{identity}", headers=auth_headers).status_code == 204
    assert client.get("/api/v1/tasks", headers=auth_headers).json()["data"] == []
    assert (
        client.get("/api/v1/tasks/trash", headers=auth_headers).json()["data"][0]["id"] == identity
    )
    other = {"Authorization": f"Bearer {create_test_token(uuid.uuid4())}"}
    assert client.get("/api/v1/tasks/trash", headers=other).json()["data"] == []
    assert client.post(f"/api/v1/tasks/{identity}/restore", headers=other).status_code == 404
    restored = client.post(f"/api/v1/tasks/{identity}/restore", headers=auth_headers)
    assert restored.status_code == 200, restored.text
    assert restored.json()["data"]["subtasks"][0]["title"] == "Keep step"
    assert client.get("/api/v1/tasks/trash", headers=auth_headers).json()["data"] == []


def test_export_keeps_deleted_tasks_but_erasure_purges_them(client, auth_headers):
    identity = create(client, auth_headers, "Erase me")
    client.delete(f"/api/v1/tasks/{identity}", headers=auth_headers)
    exported = client.post("/api/v1/privacy/exports", headers=auth_headers, json={"scope": "tasks"})
    assert exported.json()["data"]["content"]["tasks"][0]["id"] == identity
    assert exported.json()["data"]["content"]["tasks"][0]["deleted_at"]
    assert client.delete("/api/v1/privacy/data/tasks", headers=auth_headers).status_code == 200
    assert client.get("/api/v1/tasks/trash", headers=auth_headers).json()["data"] == []
    assert client.post(f"/api/v1/tasks/{identity}/restore", headers=auth_headers).status_code == 404


def test_restore_rejects_a_reintroduced_cycle(client, auth_headers):
    first, second = create(client, auth_headers, "A"), create(client, auth_headers, "B")
    third = create(client, auth_headers, "C")

    def deps(identity, ids):
        return client.put(
            f"/api/v1/tasks/{identity}/dependencies", headers=auth_headers, json={"ids": ids}
        )

    assert deps(first, [second]).status_code == 200
    assert deps(third, [first]).status_code == 200
    client.delete(f"/api/v1/tasks/{first}", headers=auth_headers)
    assert deps(second, [third]).status_code == 200
    restore = client.post(f"/api/v1/tasks/{first}/restore", headers=auth_headers)
    assert restore.status_code == 409, restore.text
    assert deps(second, []).status_code == 200
    assert client.post(f"/api/v1/tasks/{first}/restore", headers=auth_headers).status_code == 200
