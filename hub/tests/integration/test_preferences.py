"""Persistence and ownership checks against real temporary SQLite storage."""

import uuid

import pytest

from tests.conftest import create_test_token


def headers(identity):
    return {"Authorization": f"Bearer {create_test_token(identity)}"}


def test_preferences_persist_and_are_isolated(client):
    first, second = uuid.uuid4(), uuid.uuid4()
    assert (
        client.patch(
            "/api/v1/preferences",
            headers=headers(first),
            json={"values": {"show_memory": False, "timezone": "America/New_York"}},
        ).status_code
        == 200
    )
    assert (
        client.get("/api/v1/preferences", headers=headers(first)).json()["data"]["show_memory"]
        is False
    )
    assert client.get("/api/v1/preferences", headers=headers(second)).json()["data"] == {}
    assert (
        client.patch(
            "/api/v1/preferences", headers=headers(first), json={"values": {"font_size": "large"}}
        ).status_code
        == 200
    )
    assert (
        client.get("/api/v1/preferences", headers=headers(first)).json()["data"]["timezone"]
        == "America/New_York"
    )


def test_preferences_require_auth_and_reject_reserved_keys(client):
    assert client.get("/api/v1/preferences").status_code == 401
    assert (
        client.patch(
            "/api/v1/preferences", headers=headers(uuid.uuid4()), json={"values": {"_planner": {}}}
        ).status_code
        == 422
    )


def test_legacy_local_ai_privacy_does_not_enable_cloud_memory(client, auth_headers):
    response = client.patch(
        "/api/v1/preferences",
        headers=auth_headers,
        json={"values": {"privacy": {"privacy_mode": "local_ai"}}},
    )
    assert response.status_code == 200
    privacy = client.get("/api/v1/privacy/preferences", headers=auth_headers)
    assert privacy.status_code == 200
    assert privacy.json()["data"]["privacy_mode"] == "memory_disabled"
    assert (
        client.patch(
            "/api/v1/privacy/preferences", headers=auth_headers, json={"privacy_mode": "local_ai"}
        ).status_code
        == 422
    )


def test_separate_privacy_changes_preserve_other_flags(client, auth_headers):
    assert (
        client.patch(
            "/api/v1/privacy/preferences",
            headers=auth_headers,
            json={"remember_journal_entries": False},
        ).status_code
        == 200
    )
    response = client.patch(
        "/api/v1/privacy/preferences", headers=auth_headers, json={"remember_conversations": False}
    )
    assert response.status_code == 200
    assert response.json()["data"]["remember_journal_entries"] is False
    assert response.json()["data"]["remember_conversations"] is False


@pytest.mark.asyncio
async def test_privacy_merge_preserves_concurrent_changes_after_retry():
    from orovi.application.services.preference_service import PreferenceService

    profile_id = uuid.uuid4()
    identity = uuid.uuid4()

    class ConflictingStore:
        def __init__(self):
            self.row = {
                "id": identity,
                "sync_version": 1,
                "settings": {"privacy": {"remember_journal_entries": True}},
            }
            self.attempts = 0

        async def list(self, table, *, filters):
            return [self.row]

        async def update(self, table, identity, patch, *, where):
            self.attempts += 1
            if self.attempts == 1:
                # Another device changes a different privacy switch before our CAS.
                self.row = {
                    **self.row,
                    "sync_version": 2,
                    "settings": {"privacy": {"remember_journal_entries": False}},
                }
                return None
            self.row = {**self.row, **patch}
            return self.row

    store = ConflictingStore()
    result = await PreferenceService(store).patch(
        profile_id, {"privacy": {"remember_conversations": False}}
    )
    assert store.attempts == 2
    assert result["privacy"] == {"remember_journal_entries": False, "remember_conversations": False}


@pytest.mark.asyncio
async def test_data_sale_preference_defaults_to_opt_out_and_is_account_owned(settings):
    from orovi.application.services.preference_service import PreferenceService
    from orovi.di.container import Container

    container = Container(settings)
    container.database.create_tables()
    service = PreferenceService(container.primary_store)
    first, second = uuid.uuid4(), uuid.uuid4()
    assert await service.data_sale_opted_out(first)
    await service.patch(first, {"data_sale_opt_out": False})
    assert not await service.data_sale_opted_out(first)
    assert await service.data_sale_opted_out(second)
    await service.patch(first, {"data_sale_opt_out": "false"})
    assert await service.data_sale_opted_out(first)
