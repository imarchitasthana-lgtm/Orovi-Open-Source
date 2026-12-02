"""Unit tests for the Hermes tool registry.

Each tool is exercised against a real ``LocalTableStore`` on an
ephemeral SQLite database, so the assertions cover the same code path
production uses (not a mock of the store).
"""

from __future__ import annotations

import uuid
from collections.abc import Iterator
from pathlib import Path

import pytest

from orovi.application.agent.agent_tools import ToolRegistry, tool_catalog
from orovi.application.agent.agent_types import AgentToolError, ToolContext
from orovi.application.ai.memory_service import MemoryService
from orovi.application.journal.journal_service import JournalService
from orovi.application.services.task_service import TaskService
from orovi.infrastructure.database.engine import Database
from orovi.infrastructure.storage.local_table_store import LocalTableStore

PROFILE_ID = uuid.UUID("11111111-1111-1111-1111-111111111111")
HOUSEHOLD_ID = uuid.UUID("22222222-2222-2222-2222-222222222222")


@pytest.fixture
def agent_db(tmp_path: Path) -> Iterator[Database]:
    database = Database(f"sqlite:///{tmp_path / 'agent.sqlite'}")
    database.create_tables()
    yield database
    database.drop_tables()


@pytest.fixture
def store(agent_db: Database) -> LocalTableStore:
    return LocalTableStore(agent_db)


@pytest.fixture
def registry(agent_db: Database, store: LocalTableStore) -> ToolRegistry:
    return ToolRegistry(
        ToolContext(
            profile_id=PROFILE_ID,
            household_id=HOUSEHOLD_ID,
            services={
                "store": store,
                "task_service": TaskService(store),
                "journal_service": JournalService(primary_store=store, database=agent_db),
                "memory_service": MemoryService(store),
            },
        )
    )


def test_catalog_lists_every_registered_tool(registry: ToolRegistry) -> None:
    text = tool_catalog()
    for name in ("create_task", "complete_task", "list_tasks", "append_journal", "remember"):
        assert name in text
        assert registry.has(name)


@pytest.mark.asyncio
async def test_create_task_writes_task_and_subtasks(registry: ToolRegistry) -> None:
    outcome = await registry.execute(
        "create_task",
        {
            "title": "Draft the launch post",
            "priority": "high",
            "task_type": "business",
            "estimated_minutes": 45,
            "subtasks": ["Outline", "Write", "Edit"],
        },
    )
    assert "Draft the launch post" in outcome.summary
    assert outcome.data["subtask_count"] == 3


@pytest.mark.asyncio
async def test_create_task_coerces_unknown_priority(registry: ToolRegistry) -> None:
    await registry.execute("create_task", {"title": "Tidy desk", "priority": "banana"})
    listed = await registry.execute("list_tasks", {"status": "open"})
    assert listed.data["tasks"][0]["priority"] == "medium"


@pytest.mark.asyncio
async def test_create_task_requires_title(registry: ToolRegistry) -> None:
    with pytest.raises(AgentToolError):
        await registry.execute("create_task", {"title": "   "})


@pytest.mark.asyncio
async def test_complete_task_matches_by_title(registry: ToolRegistry) -> None:
    await registry.execute("create_task", {"title": "Read chapter 7"})
    outcome = await registry.execute("complete_task", {"title_match": "chapter 7"})
    assert "Read chapter 7" in outcome.summary

    listed = await registry.execute("list_tasks", {"status": "completed"})
    assert len(listed.data["tasks"]) == 1


@pytest.mark.asyncio
async def test_complete_task_unknown_match_fails_closed(registry: ToolRegistry) -> None:
    with pytest.raises(AgentToolError):
        await registry.execute("complete_task", {"title_match": "nothing like this"})


@pytest.mark.asyncio
async def test_append_journal_merges_into_today(registry: ToolRegistry) -> None:
    first = await registry.execute("append_journal", {"content": "Morning: deep work."})
    second = await registry.execute("append_journal", {"content": "Afternoon: review."})
    assert first.data["revision_id"] < second.data["revision_id"]


@pytest.mark.asyncio
async def test_remember_stores_memory(registry: ToolRegistry) -> None:
    outcome = await registry.execute(
        "remember",
        {"category": "goal", "key": "ship_orovi", "value": "Ship the beta in October"},
    )
    assert outcome.data["category"] == "goal"


@pytest.mark.asyncio
async def test_remember_rejects_unknown_category(registry: ToolRegistry) -> None:
    with pytest.raises(AgentToolError):
        await registry.execute("remember", {"category": "vibes", "key": "k", "value": "v"})


@pytest.mark.asyncio
async def test_unknown_tool_fails_closed(registry: ToolRegistry) -> None:
    with pytest.raises(AgentToolError):
        await registry.execute("delete_everything", {})
