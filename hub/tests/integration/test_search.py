"""Tests for the global search endpoint (GET /api/v1/search)."""

import asyncio
import base64
import json as jsonlib
import uuid

from fastapi.testclient import TestClient

from tests.conftest import create_test_token


def _token_sub(headers: dict[str, str]) -> uuid.UUID:
    """Recover the profile id (= the token's ``sub``) from an auth header."""

    token = headers["Authorization"].split(" ", 1)[1]
    payload = jsonlib.loads(base64.urlsafe_b64decode(token.split(".")[1] + "=="))
    return uuid.UUID(str(payload["sub"]))


def _seed_owner_data(client: TestClient, headers: dict[str, str]) -> None:
    """Create one task, one goal, one journal entry, one conversation."""

    task = client.post(
        "/api/v1/tasks",
        json={
            "title": "Write the launch email",
            "description": "Remind backers about the public launch date.",
            "task_type": "project",
        },
        headers=headers,
    )
    assert task.status_code == 201

    goal = client.post(
        "/api/v1/goals",
        json={
            "title": "Read 12 books this year",
            "area": "learning",
            "motivation": "Keep a nightly reading habit.",
        },
        headers=headers,
    )
    assert goal.status_code == 201

    today = client.get("/api/v1/journal/today", headers=headers)
    assert today.status_code == 200
    entry_id = today.json()["data"]["id"]
    saved = client.put(
        f"/api/v1/journal/{entry_id}",
        json={"content": "Reflection about deep work and solar sails.", "revision_id": None},
        headers=headers,
    )
    assert saved.status_code == 200

    # Conversations have no standalone create route; seed the row the
    # way the chat service does. The profile id equals the token's sub
    # (provisioned on first sight by get_or_create_profile).
    owner = _token_sub(headers)
    store = client.app.state.container.primary_store

    async def _seed_conversation() -> None:
        await store.insert(
            "ai_conversations",
            {"profile_id": owner, "title": "Week planning session"},
        )

    asyncio.run(_seed_conversation())


def test_search_returns_grouped_real_hits(client: TestClient, auth_headers: dict) -> None:
    """Search returns only rows the caller actually owns, grouped by category."""

    _seed_owner_data(client, auth_headers)

    # Title hit on a task.
    res = client.get("/api/v1/search", params={"q": "launch email"}, headers=auth_headers)
    assert res.status_code == 200
    data = res.json()["data"]
    groups = {g["category"]: g["items"] for g in data["groups"]}
    tasks = groups.get("Tasks", [])
    assert len(tasks) == 1
    hit = tasks[0]
    assert hit["title"] == "Write the launch email"
    assert hit["href"].startswith("/tasks/")
    assert hit["category"] == "Tasks"
    assert hit["icon"] == "CheckCircle2"
    assert data["total"] >= 1

    # Body hit on a goal (motivation text).
    res = client.get("/api/v1/search", params={"q": "nightly reading"}, headers=auth_headers)
    goals = {g["category"]: g["items"] for g in res.json()["data"]["groups"]}.get("Goals", [])
    assert any(hit["title"] == "Read 12 books this year" for hit in goals)

    # Journal content hit.
    res = client.get("/api/v1/search", params={"q": "solar sails"}, headers=auth_headers)
    journal = {g["category"]: g["items"] for g in res.json()["data"]["groups"]}.get("Journal", [])
    assert len(journal) == 1
    assert journal[0]["href"].startswith("/journal/")

    # Conversation title hit.
    res = client.get("/api/v1/search", params={"q": "week planning"}, headers=auth_headers)
    chats = {g["category"]: g["items"] for g in res.json()["data"]["groups"]}.get("AI Chats", [])
    assert len(chats) == 1
    assert chats[0]["href"].startswith("/chat/")


def test_search_is_scoped_to_the_caller(client: TestClient, auth_headers: dict) -> None:
    """Another profile must never see the owner's rows."""

    _seed_owner_data(client, auth_headers)

    other_headers = {"Authorization": f"Bearer {create_test_token(uuid.uuid4())}"}
    res = client.get(
        "/api/v1/search",
        params={"q": "launch email solar sails week planning"},
        headers=other_headers,
    )
    assert res.status_code == 200
    assert res.json()["data"] == {"groups": [], "total": 0}


def test_search_empty_and_short_queries(client: TestClient, auth_headers: dict) -> None:
    """Whitespace and <3-char queries return no hits, never an error."""

    _seed_owner_data(client, auth_headers)

    # min_length=1 rejects a fully empty query with a clean 422.
    res = client.get("/api/v1/search", params={"q": ""}, headers=auth_headers)
    assert res.status_code == 422

    # Whitespace-only and <3-char queries are graceful empty results.
    for q in ("   ", "a", "zz"):
        res = client.get("/api/v1/search", params={"q": q}, headers=auth_headers)
        assert res.status_code == 200
        assert res.json()["data"] == {"groups": [], "total": 0}


def test_search_skips_empty_journal_shells(client: TestClient, auth_headers: dict) -> None:
    """The auto-created empty 'today' entry must not be searchable."""

    today = client.get("/api/v1/journal/today", headers=auth_headers)
    assert today.status_code == 200

    res = client.get("/api/v1/search", params={"q": "journal"}, headers=auth_headers)
    assert res.status_code == 200
    assert res.json()["data"] == {"groups": [], "total": 0}


def test_search_includes_owned_life_records(client: TestClient, auth_headers: dict) -> None:
    """Notes and projects can be retrieved by body, with real detail links."""
    ids = {}
    for kind in ("notes", "projects"):
        response = client.post(
            f"/api/v1/records/{kind}",
            headers=auth_headers,
            json={"payload": {"title": f"My {kind}", "content": "UK solar plans"}},
        )
        assert response.status_code == 201
        ids[kind] = response.json()["data"]["id"]
    response = client.get("/api/v1/search", headers=auth_headers, params={"q": "UK"})
    hits = {group["category"]: group["items"] for group in response.json()["data"]["groups"]}
    assert hits["Notes"][0]["href"] == f"/notes/{ids['notes']}"
    assert hits["Projects"][0]["href"] == f"/projects/{ids['projects']}"
    other = {"Authorization": f"Bearer {create_test_token(uuid.uuid4())}"}
    response = client.get("/api/v1/search", headers=other, params={"q": "UK"})
    assert response.json()["data"] == {"groups": [], "total": 0}


def test_search_includes_calendar_and_books(client: TestClient, auth_headers: dict) -> None:
    # Provision the profile before inserting foreign-key-linked records.
    assert (
        client.post(
            "/api/v1/tasks",
            headers=auth_headers,
            json={"title": "Provision", "task_type": "personal"},
        ).status_code
        == 201
    )
    owner = _token_sub(auth_headers)
    store = client.app.state.container.primary_store

    async def seed():
        profile = await store.get("profiles", owner)
        await store.insert(
            "calendar_events",
            {
                "household_id": profile["household_id"],
                "created_by_id": owner,
                "title": "Solar workshop",
                "category": "appointment",
                "start_at": "2026-10-01T12:00:00+00:00",
                "end_at": "2026-10-01T13:00:00+00:00",
            },
        )
        await store.insert(
            "books",
            {
                "profile_id": owner,
                "title": "Orbital mechanics",
                "author": "Solar Society",
                "total_pages": 200,
            },
        )

    asyncio.run(seed())
    response = client.get("/api/v1/search", headers=auth_headers, params={"q": "solar"})
    assert response.status_code == 200
    hits = {group["category"]: group["items"] for group in response.json()["data"]["groups"]}
    assert hits["Calendar"][0]["href"] == "/calendar"
    assert hits["Reading"][0]["href"].startswith("/reading/")
    other = {"Authorization": f"Bearer {create_test_token(uuid.uuid4())}"}
    assert (
        client.get("/api/v1/search", headers=other, params={"q": "solar"}).json()["data"]["total"]
        == 0
    )
