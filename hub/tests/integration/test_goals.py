"""Tests for goal endpoints."""

from fastapi.testclient import TestClient


def test_create_and_list_goal(client: TestClient, auth_headers: dict) -> None:
    create = client.post(
        "/api/v1/goals",
        json={
            "title": "Get into medical school",
            "area": "school",
            "importance": 5,
            "milestones": [
                {"title": "Finish biology review", "sort_order": 1},
                {"title": "Take the practice exam", "sort_order": 2},
            ],
        },
        headers=auth_headers,
    )
    assert create.status_code == 201
    created = create.json()["data"]
    assert created["title"] == "Get into medical school"
    assert created["area"] == "school"
    assert created["status"] == "active"
    assert created["importance"] == 5
    assert created["owner_id"]
    assert created["household_id"]
    assert len(created["milestones"]) == 2
    assert created["milestones"][0]["status"] == "pending"
    assert created["milestones"][0]["sort_order"] == 1
    assert created["related_task_ids"] == []
    assert created["related_habit_ids"] == []

    listing = client.get("/api/v1/goals", headers=auth_headers)
    assert listing.status_code == 200
    assert len(listing.json()["data"]) == 1
    assert listing.json()["data"][0]["id"] == created["id"]


def test_get_goal_and_update_progress(client: TestClient, auth_headers: dict) -> None:
    create = client.post(
        "/api/v1/goals",
        json={"title": "Run a half marathon", "area": "health", "importance": 4},
        headers=auth_headers,
    )
    assert create.status_code == 201
    goal_id = create.json()["data"]["id"]

    detail = client.get(f"/api/v1/goals/{goal_id}", headers=auth_headers)
    assert detail.status_code == 200
    assert detail.json()["data"]["progress_percent"] == 0

    updated = client.patch(
        f"/api/v1/goals/{goal_id}",
        json={"progress_percent": 50},
        headers=auth_headers,
    )
    assert updated.status_code == 200
    assert updated.json()["data"]["progress_percent"] == 50


def test_completing_goal_sets_status_and_timestamp(client: TestClient, auth_headers: dict) -> None:
    create = client.post(
        "/api/v1/goals",
        json={"title": "Ship the launch", "area": "business"},
        headers=auth_headers,
    )
    goal_id = create.json()["data"]["id"]

    completed = client.patch(
        f"/api/v1/goals/{goal_id}",
        json={"status": "completed"},
        headers=auth_headers,
    )
    assert completed.status_code == 200
    data = completed.json()["data"]
    assert data["status"] == "completed"
    assert data["completed_at"] is not None

    listing = client.get("/api/v1/goals", headers=auth_headers)
    assert listing.json()["data"][0]["status"] == "completed"


def test_delete_goal(client: TestClient, auth_headers: dict) -> None:
    create = client.post(
        "/api/v1/goals",
        json={"title": "Temporary goal", "area": "personal_growth"},
        headers=auth_headers,
    )
    goal_id = create.json()["data"]["id"]

    deleted = client.delete(f"/api/v1/goals/{goal_id}", headers=auth_headers)
    assert deleted.status_code == 204

    missing = client.get(f"/api/v1/goals/{goal_id}", headers=auth_headers)
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "goal_not_found"


def test_goal_ownership_is_scoped_to_profile(client: TestClient, auth_headers: dict) -> None:
    import uuid

    from tests.conftest import create_test_token

    create = client.post(
        "/api/v1/goals",
        json={"title": "Private goal", "area": "learning"},
        headers=auth_headers,
    )
    goal_id = create.json()["data"]["id"]

    # A different profile's token must not see or mutate the goal.
    other_headers = {"Authorization": f"Bearer {create_test_token(uuid.uuid4())}"}
    fetch = client.get(f"/api/v1/goals/{goal_id}", headers=other_headers)
    assert fetch.status_code == 404
    assert fetch.json()["error"]["code"] == "goal_not_found"


def test_milestone_completion_rolls_up_goal_progress(
    client: TestClient, auth_headers: dict
) -> None:
    """Completing a milestone recomputes the goal's progress_percent.

    Two milestones, both pending → 0%. Completing the first → 50%.
    Completing the second → 100%.
    """

    create = client.post(
        "/api/v1/goals",
        json={
            "title": "Run a marathon",
            "area": "health",
            "milestones": [
                {"title": "Couch to 5k", "sort_order": 1},
                {"title": "Finish the 20-mile long run", "sort_order": 2},
            ],
        },
        headers=auth_headers,
    )
    assert create.status_code == 201
    created = create.json()["data"]
    goal_id = created["id"]
    first_id = created["milestones"][0]["id"]
    second_id = created["milestones"][1]["id"]
    assert created["progress_percent"] == 0

    # Complete the first milestone → 1 of 2 done.
    done = client.patch(
        f"/api/v1/goals/{goal_id}/milestones/{first_id}",
        json={"status": "completed"},
        headers=auth_headers,
    )
    assert done.status_code == 200
    data = done.json()["data"]
    assert data["status"] == "completed"
    assert data["progress_percent"] == 100
    assert data["completed_at"] is not None

    detail = client.get(f"/api/v1/goals/{goal_id}", headers=auth_headers)
    assert detail.json()["data"]["progress_percent"] == 50

    # Re-open it → progress drops back to 0.
    reopened = client.patch(
        f"/api/v1/goals/{goal_id}/milestones/{first_id}",
        json={"status": "in_progress"},
        headers=auth_headers,
    )
    assert reopened.status_code == 200
    assert reopened.json()["data"]["completed_at"] is None
    detail = client.get(f"/api/v1/goals/{goal_id}", headers=auth_headers)
    assert detail.json()["data"]["progress_percent"] == 0

    # Complete both → 100%.
    for milestone_id in (first_id, second_id):
        client.patch(
            f"/api/v1/goals/{goal_id}/milestones/{milestone_id}",
            json={"status": "completed"},
            headers=auth_headers,
        )
    detail = client.get(f"/api/v1/goals/{goal_id}", headers=auth_headers)
    assert detail.json()["data"]["progress_percent"] == 100


def test_milestone_patch_updates_fields(client: TestClient, auth_headers: dict) -> None:
    create = client.post(
        "/api/v1/goals",
        json={
            "title": "Ship the launch",
            "area": "business",
            "milestones": [{"title": "Draft the landing page", "sort_order": 1}],
        },
        headers=auth_headers,
    )
    goal_id = create.json()["data"]["id"]
    milestone_id = create.json()["data"]["milestones"][0]["id"]

    patched = client.patch(
        f"/api/v1/goals/{goal_id}/milestones/{milestone_id}",
        json={"title": "Publish the landing page", "progress_percent": 60},
        headers=auth_headers,
    )
    assert patched.status_code == 200
    data = patched.json()["data"]
    assert data["title"] == "Publish the landing page"
    assert data["progress_percent"] == 60

    # Partial progress contributes to the goal rollup (60/1 → 60).
    detail = client.get(f"/api/v1/goals/{goal_id}", headers=auth_headers)
    assert detail.json()["data"]["progress_percent"] == 60


def test_milestone_ownership_is_scoped_to_profile(client: TestClient, auth_headers: dict) -> None:
    import uuid

    from tests.conftest import create_test_token

    create = client.post(
        "/api/v1/goals",
        json={
            "title": "Private goal",
            "area": "learning",
            "milestones": [{"title": "Secret step", "sort_order": 1}],
        },
        headers=auth_headers,
    )
    goal_id = create.json()["data"]["id"]
    milestone_id = create.json()["data"]["milestones"][0]["id"]

    other_headers = {"Authorization": f"Bearer {create_test_token(uuid.uuid4())}"}
    patch = client.patch(
        f"/api/v1/goals/{goal_id}/milestones/{milestone_id}",
        json={"status": "completed"},
        headers=other_headers,
    )
    assert patch.status_code == 404
    assert patch.json()["error"]["code"] == "milestone_not_found"

    # A random milestone id on the owned goal is equally opaque.
    random_patch = client.patch(
        f"/api/v1/goals/{goal_id}/milestones/{uuid.uuid4()}",
        json={"status": "completed"},
        headers=auth_headers,
    )
    assert random_patch.status_code == 404


def test_create_and_delete_milestone(client: TestClient, auth_headers: dict) -> None:
    create = client.post(
        "/api/v1/goals",
        json={"title": "Build a studio", "area": "creative", "importance": 4},
        headers=auth_headers,
    )
    goal_id = create.json()["data"]["id"]

    # Append a milestone after creation.
    added = client.post(
        f"/api/v1/goals/{goal_id}/milestones",
        json={"title": "Scout spaces", "sort_order": 0},
        headers=auth_headers,
    )
    assert added.status_code == 201
    milestone = added.json()["data"]
    assert milestone["goal_id"] == goal_id
    assert milestone["status"] == "pending"
    assert milestone["progress_percent"] == 0

    detail = client.get(f"/api/v1/goals/{goal_id}", headers=auth_headers)
    assert len(detail.json()["data"]["milestones"]) == 1

    # Delete it again.
    deleted = client.delete(
        f"/api/v1/goals/{goal_id}/milestones/{milestone['id']}",
        headers=auth_headers,
    )
    assert deleted.status_code == 204
    detail = client.get(f"/api/v1/goals/{goal_id}", headers=auth_headers)
    assert detail.json()["data"]["milestones"] == []

    # Deleting a foreign milestone is an opaque 404.
    import uuid

    from tests.conftest import create_test_token

    other_headers = {"Authorization": f"Bearer {create_test_token(uuid.uuid4())}"}
    foreign = client.delete(
        f"/api/v1/goals/{goal_id}/milestones/{uuid.uuid4()}",
        headers=other_headers,
    )
    assert foreign.status_code == 404


def test_reorder_milestones(client: TestClient, auth_headers: dict) -> None:
    create = client.post(
        "/api/v1/goals",
        json={
            "title": "Plan the move",
            "area": "personal_growth",
            "milestones": [
                {"title": "First", "sort_order": 0},
                {"title": "Second", "sort_order": 1},
                {"title": "Third", "sort_order": 2},
            ],
        },
        headers=auth_headers,
    )
    goal_id = create.json()["data"]["id"]
    ids = [m["id"] for m in create.json()["data"]["milestones"]]

    # Reverse the order.
    reordered = client.put(
        f"/api/v1/goals/{goal_id}/milestones/order",
        json={"milestone_ids": list(reversed(ids))},
        headers=auth_headers,
    )
    assert reordered.status_code == 200
    after = reordered.json()["data"]
    assert [m["id"] for m in after] == list(reversed(ids))
    assert [m["sort_order"] for m in after] == [0, 1, 2]

    # A non-permutation is rejected.
    bad = client.put(
        f"/api/v1/goals/{goal_id}/milestones/order",
        json={"milestone_ids": [ids[0]]},
        headers=auth_headers,
    )
    assert bad.status_code == 400


def test_task_goal_linking_surfaces_related_tasks(client: TestClient, auth_headers: dict) -> None:
    """Tasks created with a goal_id appear in the goal's related_task_ids."""

    create = client.post(
        "/api/v1/goals",
        json={"title": "Launch day", "area": "business"},
        headers=auth_headers,
    )
    goal_id = create.json()["data"]["id"]

    linked = client.post(
        "/api/v1/tasks",
        json={"title": "Write the launch email", "task_type": "project", "goal_id": goal_id},
        headers=auth_headers,
    )
    assert linked.status_code == 201
    assert linked.json()["data"]["goal_id"] == goal_id

    detail = client.get(f"/api/v1/goals/{goal_id}", headers=auth_headers)
    related = detail.json()["data"]["related_task_ids"]
    assert len(related) == 1
    assert related[0] == linked.json()["data"]["id"]

    # Unlinked tasks do not leak in.
    client.post(
        "/api/v1/tasks",
        json={"title": "Unrelated errand", "task_type": "chore"},
        headers=auth_headers,
    )
    detail = client.get(f"/api/v1/goals/{goal_id}", headers=auth_headers)
    assert len(detail.json()["data"]["related_task_ids"]) == 1


def test_backfill_recomputes_stale_goal_progress(client: TestClient, auth_headers: dict) -> None:
    """backfill_progress repairs rows created before the rollup existed."""

    from orovi.application.services.goal_service import GoalService

    create = client.post(
        "/api/v1/goals",
        json={
            "title": "Stale goal",
            "area": "career",
            "milestones": [
                {"title": "Done step", "sort_order": 1},
                {"title": "Todo step", "sort_order": 2},
            ],
        },
        headers=auth_headers,
    )
    created = create.json()["data"]
    goal_id = created["id"]
    done_id = created["milestones"][0]["id"]

    # Simulate a pre-rollup database: complete a milestone, then reset
    # the goal's stored percentage directly so it is stale.
    client.patch(
        f"/api/v1/goals/{goal_id}/milestones/{done_id}",
        json={"status": "completed"},
        headers=auth_headers,
    )
    store = client.app.state.container.primary_store
    import asyncio
    import uuid as uuid_module

    async def _stale() -> None:
        await store.update("goals", uuid_module.UUID(goal_id), {"progress_percent": 0})

    asyncio.run(_stale())
    detail = client.get(f"/api/v1/goals/{goal_id}", headers=auth_headers)
    assert detail.json()["data"]["progress_percent"] == 0

    # Backfill should restore 50% (1 of 2 milestones complete).
    async def _backfill() -> int:
        return await GoalService(store).backfill_progress()

    updated = asyncio.run(_backfill())
    assert updated == 1
    detail = client.get(f"/api/v1/goals/{goal_id}", headers=auth_headers)
    assert detail.json()["data"]["progress_percent"] == 50
