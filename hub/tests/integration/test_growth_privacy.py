"""Privacy export and complete deletion for user-owned growth data.

Growth records (identity, weekly plans/outcomes, evidence, events, AI turns,
activations) live in ``product_records`` keyed by ``profile_id`` and must be
included in privacy exports and erased by complete deletion, scoped to the
account that owns them.
"""

from __future__ import annotations

import uuid

from tests.conftest import create_test_token


def data(response, status=200):
    assert response.status_code == status, response.text
    return response.json()["data"]


GROWTH_KINDS = {"growth_identity", "growth_plans", "growth_evidence", "growth_events"}


def growth_kinds(content) -> set[str]:
    return {row["kind"] for row in content["records"]}


def provision_growth(client, headers, week_start="2026-09-28"):
    """Create identity, a weekly plan with outcomes, evidence, and an event."""
    goal = data(
        client.post(
            "/api/v1/goals",
            headers=headers,
            json={"title": "Publish portfolio", "area": "creative"},
        ),
        201,
    )
    task = data(
        client.post(
            "/api/v1/tasks",
            headers=headers,
            json={
                "title": "Draft homepage",
                "task_type": "personal",
                "goal_id": goal["id"],
                "estimated_minutes": 30,
            },
        ),
        201,
    )
    data(
        client.put(
            "/api/v1/growth/identity",
            headers=headers,
            json={"becoming": "A confident creator", "timezone": "UTC"},
        )
    )
    outcome_id = str(uuid.uuid4())
    data(
        client.put(
            f"/api/v1/growth/weeks/{week_start}",
            headers=headers,
            json={
                "outcomes": [
                    {
                        "id": outcome_id,
                        "goal_id": goal["id"],
                        "title": "A portfolio draft ready for feedback",
                        "task_ids": [task["id"]],
                    }
                ]
            },
        ),
    )
    data(
        client.post(
            "/api/v1/growth/evidence",
            headers=headers,
            json={
                "goal_id": goal["id"],
                "note": "Two people reviewed the draft",
                "metric": "Reviewers",
                "value": 2,
                "unit": "people",
            },
        ),
        201,
    )
    data(
        client.put(
            "/api/v1/growth/events",
            headers=headers,
            json={"event": "active_day", "date": "2026-10-03"},
        ),
    )
    return outcome_id


def test_export_includes_growth_weekly_outcomes_and_evidence(client, auth_headers):
    outcome_id = provision_growth(client, auth_headers)

    exported = client.post(
        "/api/v1/privacy/exports", headers=auth_headers, json={"scope": "all", "format": "json"}
    )
    assert exported.status_code == 201, exported.text
    content = exported.json()["data"]["content"]
    kinds = growth_kinds(content)
    assert kinds >= GROWTH_KINDS, f"growth records missing from export: {kinds}"

    # Weekly outcomes are part of the plan payload.
    plans = [row for row in content["records"] if row["kind"] == "growth_plans"]
    assert plans, "growth plan missing from export"
    assert any(
        outcome_id == str(item["id"]) for plan in plans for item in plan["payload"]["outcomes"]
    )

    # Evidence survives in the export.
    evidence = [row for row in content["records"] if row["kind"] == "growth_evidence"]
    assert evidence, "growth evidence missing from export"
    assert any(row["payload"]["note"] == "Two people reviewed the draft" for row in evidence)


def test_export_is_isolated_per_account(client, auth_headers):
    provision_growth(client, auth_headers)
    other = {"Authorization": f"Bearer {create_test_token(uuid.uuid4())}"}
    provision_growth(client, other, week_start="2026-10-05")

    mine = client.post(
        "/api/v1/privacy/exports", headers=auth_headers, json={"scope": "all", "format": "json"}
    )
    theirs = client.post(
        "/api/v1/privacy/exports", headers=other, json={"scope": "all", "format": "json"}
    )
    assert mine.status_code == 201 and theirs.status_code == 201
    mine_kinds = growth_kinds(mine.json()["data"]["content"])
    theirs_kinds = growth_kinds(theirs.json()["data"]["content"])
    assert mine_kinds >= GROWTH_KINDS
    assert theirs_kinds >= GROWTH_KINDS
    # Each account sees only its own weekly outcomes and evidence.
    mine_ids = {
        str(item["id"])
        for plan in mine.json()["data"]["content"]["records"]
        if plan["kind"] == "growth_plans"
        for item in plan["payload"]["outcomes"]
    }
    theirs_ids = {
        str(item["id"])
        for plan in theirs.json()["data"]["content"]["records"]
        if plan["kind"] == "growth_plans"
        for item in plan["payload"]["outcomes"]
    }
    assert mine_ids.isdisjoint(theirs_ids)


def test_complete_deletion_removes_growth_records(client, auth_headers):
    outcome_id = provision_growth(client, auth_headers)
    before = client.post(
        "/api/v1/privacy/exports", headers=auth_headers, json={"scope": "all", "format": "json"}
    )
    assert growth_kinds(before.json()["data"]["content"]) >= GROWTH_KINDS

    deleted = client.delete("/api/v1/privacy/data/all", headers=auth_headers)
    assert deleted.status_code == 200, deleted.text

    after = client.post(
        "/api/v1/privacy/exports", headers=auth_headers, json={"scope": "all", "format": "json"}
    )
    assert after.status_code == 201
    remaining = growth_kinds(after.json()["data"]["content"])
    assert remaining.isdisjoint(GROWTH_KINDS), f"growth records remain after deletion: {remaining}"

    # The deleted weekly outcome must not resurface in a new export.
    payload = after.json()["data"]["content"]
    for row in payload["records"]:
        if row["kind"] == "growth_plans":
            assert outcome_id not in {str(item["id"]) for item in row["payload"]["outcomes"]}


def test_deleting_all_data_is_account_scoped(client, auth_headers):
    provision_growth(client, auth_headers)
    other = {"Authorization": f"Bearer {create_test_token(uuid.uuid4())}"}
    other_outcome_id = provision_growth(client, other, week_start="2026-10-05")

    assert client.delete("/api/v1/privacy/data/all", headers=auth_headers).status_code == 200

    theirs = client.post(
        "/api/v1/privacy/exports", headers=other, json={"scope": "all", "format": "json"}
    )
    assert theirs.status_code == 201
    their_records = {
        str(item["id"])
        for row in theirs.json()["data"]["content"]["records"]
        if row["kind"] == "growth_plans"
        for item in row["payload"]["outcomes"]
    }
    assert other_outcome_id in their_records
