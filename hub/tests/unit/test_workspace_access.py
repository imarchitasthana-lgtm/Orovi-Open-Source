import uuid

import pytest
from fastapi import HTTPException

from orovi.application.agent.agent_tools import ToolRegistry
from orovi.application.agent.agent_types import AgentToolError, ToolContext
from orovi.application.ai.workspace_context import WorkspaceContext
from orovi.application.services.preference_service import PreferenceService
from orovi.presentation.api.ai_limits import AccountAILimiter


@pytest.mark.asyncio
async def test_workspace_only_reads_owned_allowed_documents(journal_service, profile_id):
    store = journal_service._primary
    for owner, kind, payload in [
        (profile_id, "notes", {"title": "My note", "content": "My own detail"}),
        (uuid.uuid4(), "notes", {"title": "Other account secret"}),
        (profile_id, "ai_credentials", {"key": "provider-secret"}),
    ]:
        await store.insert(
            "product_records", {"profile_id": owner, "kind": kind, "payload": payload}
        )
    result = await WorkspaceContext(store).build(profile_id)
    assert "My own detail" in result
    assert "Other account secret" not in result
    assert "provider-secret" not in result
    await PreferenceService(store).patch(profile_id, {"privacy": {"ai_memory_enabled": False}})
    assert await WorkspaceContext(store).build(profile_id) is None


@pytest.mark.asyncio
async def test_journal_toggle_blocks_tools_and_extraction(journal_service, profile_id, settings):
    from orovi.application.ai.memory_service import MemoryService
    from orovi.application.journal.extraction_pipeline import JournalExtractionPipeline
    from orovi.infrastructure.ai.fake_ai_provider import FakeAIProvider

    store = journal_service._primary
    entry = await journal_service.get_or_create_today(profile_id)
    await PreferenceService(store).patch(
        profile_id, {"privacy": {"remember_journal_entries": False}}
    )
    provider = FakeAIProvider()
    pipeline = JournalExtractionPipeline(
        ai_provider=provider,
        memory_service=MemoryService(store),
        journal_service=journal_service,
        settings=settings,
    )
    await pipeline.run_for(uuid.UUID(str(entry["id"])))
    assert not provider.calls
    registry = ToolRegistry(
        ToolContext(
            profile_id=profile_id,
            household_id=None,
            services={"store": store, "journal_service": journal_service},
        )
    )
    with pytest.raises(AgentToolError, match="turned off"):
        await registry.execute("append_journal", {"content": "AI should not read or append"})


@pytest.mark.asyncio
@pytest.mark.parametrize("raw", ["false", None, [], {}])
async def test_malformed_journal_permission_never_grants_access(journal_service, profile_id, raw):
    prefs = PreferenceService(journal_service._primary)
    await prefs.patch(profile_id, {"privacy": {"remember_journal_entries": raw}})
    assert not await prefs.journal_ai_allowed(profile_id)


def test_ai_rate_limits_are_account_scoped_and_supply_retry_after(monkeypatch):
    from orovi.presentation.api import ai_limits

    clock = [100.0]
    monkeypatch.setattr(ai_limits.time, "monotonic", lambda: clock[0])
    limiter = AccountAILimiter(per_minute=60, burst=1)
    limiter.check("first")
    with pytest.raises(HTTPException) as caught:
        limiter.check("first")
    assert caught.value.status_code == 429
    assert caught.value.headers["Retry-After"] == "1"
    limiter.check("second")
    clock[0] += 1
    limiter.check("first")
