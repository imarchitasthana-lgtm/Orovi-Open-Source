import uuid

from tests.conftest import create_test_token


def auth(identity):
    return {"Authorization": f"Bearer {create_test_token(identity)}"}


def test_owned_records_persist_and_detect_stale_edits(client):
    owner, other = uuid.uuid4(), uuid.uuid4()
    response = client.post(
        "/api/v1/records/projects",
        headers=auth(owner),
        json={"payload": {"title": "Real project", "owner_id": str(other)}},
    )
    assert response.status_code == 201
    row = response.json()["data"]
    path = f"/api/v1/records/projects/{row['id']}"
    assert client.get(path, headers=auth(other)).status_code == 404
    assert client.get(path, headers=auth(owner)).json()["data"]["title"] == "Real project"
    assert (
        client.patch(
            path,
            headers=auth(owner),
            json={"payload": {"title": "Updated"}, "revision": row["revision"]},
        ).status_code
        == 200
    )
    assert (
        client.patch(
            path,
            headers=auth(owner),
            json={"payload": {"title": "Stale"}, "revision": row["revision"]},
        ).status_code
        == 409
    )


def test_plan_approval_is_idempotent_and_undo_is_owned(client):
    owner, other = uuid.uuid4(), uuid.uuid4()
    task = client.post(
        "/api/v1/tasks",
        headers=auth(owner),
        json={"title": "Write", "task_type": "personal", "estimated_minutes": 30},
    )
    assert task.status_code in {200, 201}, task.text
    proposal = client.post(
        "/api/v1/planner/proposals",
        headers=auth(owner),
        json={"date": "2026-10-12", "timezone": "America/New_York"},
    )
    assert proposal.status_code == 201, proposal.text
    identity = proposal.json()["data"]["id"]
    assert proposal.json()["data"]["blocks"]
    accept = f"/api/v1/planner/proposals/{identity}/accept"
    assert client.post(accept, headers=auth(other)).status_code == 404
    assert client.post(accept, headers=auth(owner)).status_code == 200
    assert client.post(accept, headers=auth(owner)).status_code == 200
    assert (
        client.post(f"/api/v1/planner/plans/{identity}/undo", headers=auth(owner)).json()["data"][
            "state"
        ]
        == "undone"
    )
