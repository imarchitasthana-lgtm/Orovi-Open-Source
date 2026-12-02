"""Regression checks for private health and AI memory ownership boundaries."""

import uuid
from functools import partial

import pytest

from tests.conftest import create_test_token


def headers(owner):
    return {"Authorization": f"Bearer {create_test_token(owner)}"}


def provision(client, owner):
    result = client.post(
        "/api/v1/auth/device-register",
        headers=headers(owner),
        json={"name": "Isolation test", "platform": "web"},
    )
    assert result.status_code == 201, result.text


def test_health_entries_require_authentication(client):
    assert client.get("/health").status_code == 200
    assert client.get("/health/entry").status_code == 401
    assert client.post("/health/entry", json={"sleep_hours": 7}).status_code == 401


def test_health_reads_are_owned_even_with_victim_filters(client):
    owner, other = uuid.uuid4(), uuid.uuid4()
    provision(client, owner)
    provision(client, other)
    store = client.app.state.container.primary_store
    profile = client.portal.call(partial(store.get, "profiles", owner))
    row = client.portal.call(
        partial(
            store.insert,
            "health_entries",
            {
                "profile_id": owner,
                "household_id": profile["household_id"],
                "sleep_hours": 7.5,
                "note": "private health detail",
            },
        )
    )
    mine = client.get("/health/entry", headers=headers(owner))
    assert mine.status_code == 200
    assert any(item["id"] == str(row["id"]) for item in mine.json()["data"])
    assert client.get("/health/entry", headers=headers(other)).json()["data"] == []
    attack = client.get(f"/health/entry?profile_id={owner}", headers=headers(other))
    assert attack.status_code == 403
    assert "private health detail" not in attack.text


def test_health_writes_derive_owner_and_preserve_supported_values(client):
    owner, other = uuid.uuid4(), uuid.uuid4()
    provision(client, owner)
    forged = client.post(
        "/health/entry",
        headers=headers(owner),
        json={
            "profile_id": str(other),
            "sleep_hours": 8,
        },
    )
    assert forged.status_code == 403
    saved = client.post(
        "/health/entry",
        headers=headers(owner),
        json={
            "sleep_hours": 7.5,
            "hrv": 60,
            "readiness": 80,
            "notes": "My own note",
        },
    )
    assert saved.status_code == 201, saved.text
    row = client.get("/health/entry", headers=headers(owner)).json()["data"][0]
    assert row["profile_id"] == str(owner)
    assert float(row["sleep_hours"]) == 7.5
    assert row["notes"] == "My own note"
    assert row["hrv"] == 60


@pytest.mark.parametrize("supplied", ["profile", "household"])
def test_health_rejects_forged_workspace_queries(client, supplied):
    owner = uuid.uuid4()
    result = client.get(
        f"/health/entry?{supplied}_id={uuid.uuid4()}",
        headers=headers(owner),
    )
    assert result.status_code == 403


def test_memory_archive_cannot_read_or_modify_another_account(client):
    owner, other = uuid.uuid4(), uuid.uuid4()
    provision(client, owner)
    provision(client, other)
    created = client.post(
        "/api/v1/ai/memory",
        headers=headers(owner),
        json={
            "category": "preference",
            "key": "secret",
            "value": {"text": "private memory"},
        },
    )
    assert created.status_code == 201, created.text
    memory_id = created.json()["data"]["id"]
    path = f"/api/v1/ai/memory/{memory_id}/archive"
    attack = client.post(path, headers=headers(other))
    assert attack.status_code == 404
    assert "private memory" not in attack.text
    mine = client.get("/api/v1/ai/memory", headers=headers(owner)).json()["data"]
    assert any(row["id"] == memory_id and not row["is_archived"] for row in mine)
    assert client.post(path, headers=headers(owner)).status_code == 200
    assert (
        client.post(
            f"/api/v1/ai/memory/{uuid.uuid4()}/archive",
            headers=headers(other),
        ).status_code
        == 404
    )


def device_session(client, owner, name="Browser"):
    response = client.post(
        "/api/v1/auth/device-register",
        headers=headers(owner),
        json={"name": name, "platform": "web"},
    )
    assert response.status_code == 201, response.text
    return response.json()["data"]


def bearer(session):
    return {"Authorization": f"Bearer {session['hub_token']}"}


def test_logout_revokes_hub_replay_and_login_uses_a_new_device(client):
    owner = uuid.uuid4()
    first = device_session(client, owner)
    second = device_session(client, owner, "Other browser")
    assert client.get("/api/v1/auth/me", headers=bearer(first)).status_code == 200
    assert client.post("/api/v1/auth/logout", headers=bearer(first)).status_code == 200
    for path in ("/api/v1/auth/me", "/api/v1/tasks", "/health/entry", "/api/v1/ai/memory"):
        assert client.get(path, headers=bearer(first)).status_code == 401
    assert client.get("/api/v1/auth/me", headers=bearer(second)).status_code == 200
    fresh = device_session(client, owner)
    assert fresh["device_id"] != first["device_id"]
    assert client.get("/api/v1/auth/me", headers=bearer(fresh)).status_code == 200
    assert client.get("/api/v1/auth/me", headers=bearer(first)).status_code == 401


def test_device_uses_current_workspace_and_rejects_disabled_or_deleted_rows(client):
    owner = uuid.uuid4()
    session = device_session(client, owner)
    store = client.app.state.container.primary_store
    workspace = client.portal.call(partial(store.insert, "households", {"name": "Moved"}))
    client.portal.call(partial(store.update, "profiles", owner, {"household_id": workspace["id"]}))
    current = client.get("/api/v1/auth/me", headers=bearer(session)).json()["data"]
    assert current["household_id"] == str(workspace["id"])
    client.portal.call(
        partial(
            store.update,
            "devices",
            uuid.UUID(session["device_id"]),
            {"is_active": False},
        )
    )
    assert client.get("/api/v1/auth/me", headers=bearer(session)).status_code == 401
    fresh = device_session(client, owner)
    client.portal.call(partial(store.delete, "profiles", owner))
    assert client.get("/api/v1/auth/me", headers=bearer(fresh)).status_code == 401


def test_websocket_requires_a_live_token_and_owned_workspace(client):
    from starlette.websockets import WebSocketDisconnect

    owner = uuid.uuid4()
    session = device_session(client, owner)
    principal = client.get("/api/v1/auth/me", headers=bearer(session)).json()["data"]
    household = principal["household_id"]
    for token, workspace in (("invalid", household), (session["hub_token"], str(uuid.uuid4()))):
        with (
            pytest.raises(WebSocketDisconnect) as caught,
            client.websocket_connect(
                f"/api/v1/widgets/ws?household_id={workspace}&token={token}",
            ),
        ):
            pytest.fail("Connection must not be accepted")
        assert caught.value.code == 1008
    path = f"/api/v1/widgets/ws?household_id={household}&token={session['hub_token']}"
    with client.websocket_connect(path) as websocket:
        assert websocket.receive_json()["type"] == "connected"
        websocket.send_text("ping")
        assert websocket.receive_json()["type"] == "pong"
    assert client.post("/api/v1/auth/logout", headers=bearer(session)).status_code == 200
    with pytest.raises(WebSocketDisconnect), client.websocket_connect(path):
        pytest.fail("Revoked token must not reconnect")


def test_tasks_cannot_attach_to_another_accounts_goal(client):
    owner, other = uuid.uuid4(), uuid.uuid4()
    goal = client.post(
        "/api/v1/goals",
        headers=headers(owner),
        json={
            "title": "Private goal",
            "area": "health",
        },
    ).json()["data"]
    task_body = {"title": "Forged link", "task_type": "personal", "goal_id": goal["id"]}
    assert client.post("/api/v1/tasks", headers=headers(other), json=task_body).status_code == 409
    mine = client.post(
        "/api/v1/tasks",
        headers=headers(other),
        json={
            "title": "My task",
            "task_type": "personal",
        },
    ).json()["data"]
    assert (
        client.patch(
            f"/api/v1/tasks/{mine['id']}",
            headers=headers(other),
            json={
                "goal_id": goal["id"],
            },
        ).status_code
        == 409
    )
    assert client.post("/api/v1/tasks", headers=headers(owner), json=task_body).status_code == 201
