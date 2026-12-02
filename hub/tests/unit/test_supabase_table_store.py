"""Supabase writes must honor ORM defaults without relying on SQLite execution."""

import json
import uuid
from datetime import datetime

import httpx
import pytest

from orovi.config import Settings
from orovi.infrastructure.storage.supabase_table_store import SupabaseTableStore


@pytest.mark.asyncio
async def test_workspace_insert_supplies_required_defaults():
    captured = {}

    def respond(request):
        captured.update(json.loads(request.content))
        return httpx.Response(201, json=[captured])

    async with httpx.AsyncClient(transport=httpx.MockTransport(respond)) as client:
        store = SupabaseTableStore(
            Settings(supabase_url="http://supabase.test", primary_storage="local"), client
        )
        row = await store.insert("households", {"name": "Personal workspace"})
    assert str(uuid.UUID(row["id"])) == row["id"]
    assert datetime.fromisoformat(row["created_at"]).tzinfo is not None
    assert row["created_at"] == row["updated_at"]
    assert row["sync_version"] == 1
    assert row["sync_status"] == "pending"


@pytest.mark.asyncio
async def test_insert_preserves_explicit_values_and_conditional_null_uses_is_null():
    requests = []

    def respond(request):
        requests.append(request)
        return httpx.Response(200, json=[json.loads(request.content)])

    async with httpx.AsyncClient(transport=httpx.MockTransport(respond)) as client:
        store = SupabaseTableStore(
            Settings(supabase_url="http://supabase.test", primary_storage="local"), client
        )
        identity = uuid.uuid4()
        await store.insert(
            "beta_waitlist",
            {"id": identity, "email": "qa@example.com", "name": None, "premium_months": 0},
        )
        await store.update(
            "beta_waitlist",
            identity,
            {"name": "Alex", "preferred_theme": "charcoal_sage"},
            where={"preferred_theme": None},
        )
    record = json.loads(requests[0].content)
    assert record["id"] == str(identity)
    assert record["name"] is None
    assert record["premium_months"] == 0
    assert requests[1].url.params["preferred_theme"] == "is.null"
