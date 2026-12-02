"""Architecture-recovery regression: ``register_device`` must be idempotent.

This is the hub-side guard for the architecture-recovery directive.
A repeated ``register_device(profile_id, name, platform)`` MUST
return the same ``device_id`` for the same triple without
inserting a duplicate ``devices`` row. Without this contract,
every Supabase access-token refresh would grow the devices table
by one row forever.

The ``hub_token`` issued for repeated calls is NOT asserted for
inequality because ``HubTokenManager.create`` uses whole-second
``iat``/``exp`` and a back-to-back test run within the same
second collapses to byte-identical JWTs — making the inequality
assertion fragile. The load-bearing contract is row reuse.
"""

from __future__ import annotations

import uuid
from typing import Any

import pytest

from orovi.application.services.auth_service import AuthService


class _InMemoryStore:
    """Minimal TableStore double: just the methods AuthService uses."""

    def __init__(self) -> None:
        self.rows: dict[tuple[str, uuid.UUID], dict[str, Any]] = {}
        self.inserts: list[dict[str, Any]] = []
        self._auto = 0

    async def list(self, table: str, *, filters=None):
        result = []
        for (_, _pk), row in self.rows.items():
            if row.get("_table") != table:
                continue
            if not filters:
                result.append(row)
                continue
            if all(row.get(k) == v for k, v in filters.items()):
                result.append(row)
        return result

    async def get(self, table: str, record_id: uuid.UUID):
        return self.rows.get((table, record_id))

    async def insert(self, table: str, record: dict[str, Any]):
        self._auto += 1
        pk = record.get("id") or uuid.uuid4()
        stored = {
            "_table": table,
            "id": pk,
            "created_at": f"2026-01-01T00:00:{self._auto:02d}Z",
            **record,
        }
        self.rows[(table, pk)] = stored
        self.inserts.append(stored)
        return stored

    async def update(self, *args, **kwargs):
        return None

    async def delete(self, *args, **kwargs):
        return False


class _Settings:
    supabase_jwt_secret = "test-supabase-secret-123456789012345678901"
    supabase_jwt_audience = "authenticated"
    hub_jwt_secret = "test-hub-secret-123456789012345678901"


@pytest.mark.asyncio
async def test_register_device_is_idempotent_on_triple():
    """Two calls with the same (profile_id, name, platform) reuse one row."""

    store = _InMemoryStore()
    auth_service = AuthService(store, _Settings())  # type: ignore[arg-type]

    profile_id = uuid.uuid4()
    household_id = uuid.uuid4()

    first_device, _first_token = await auth_service.register_device(
        profile_id=profile_id,
        name="Web Dashboard",
        platform="web",
        household_id=household_id,
    )
    first_device_id = str(first_device["id"])

    second_device, _second_token = await auth_service.register_device(
        profile_id=profile_id,
        name="Web Dashboard",
        platform="web",
        household_id=household_id,
    )

    assert str(second_device["id"]) == first_device_id
    assert len(store.inserts) == 1, (
        f"register_device inserted twice; the second call should reuse the row. "
        f"inserts={store.inserts!r}"
    )


@pytest.mark.asyncio
async def test_register_device_distinguishes_platform():
    """A different platform for the same profile inserts a new row."""

    store = _InMemoryStore()
    auth_service = AuthService(store, _Settings())  # type: ignore[arg-type]

    profile_id = uuid.uuid4()

    web, _ = await auth_service.register_device(
        profile_id=profile_id,
        name="Web Dashboard",
        platform="web",
    )
    ipad, _ = await auth_service.register_device(
        profile_id=profile_id,
        name="iPad",
        platform="parent_ios",
    )

    assert str(web["id"]) != str(ipad["id"])
    assert len(store.inserts) == 2


@pytest.mark.asyncio
async def test_register_device_distinguishes_profiles():
    """Two profiles sharing the same (name, platform) get distinct devices."""

    store = _InMemoryStore()
    auth_service = AuthService(store, _Settings())  # type: ignore[arg-type]

    profile_a = uuid.uuid4()
    profile_b = uuid.uuid4()

    a_device, _ = await auth_service.register_device(
        profile_id=profile_a,
        name="Shared name",
        platform="web",
    )
    b_device, _ = await auth_service.register_device(
        profile_id=profile_b,
        name="Shared name",
        platform="web",
    )

    assert str(a_device["id"]) != str(b_device["id"])
    assert len(store.inserts) == 2
