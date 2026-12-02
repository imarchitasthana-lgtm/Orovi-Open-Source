"""Unit tests for the Hermes :class:`AgentService` state machine."""

from __future__ import annotations

import json
import uuid
from collections.abc import AsyncIterator
from pathlib import Path

import pytest

from orovi.application.agent.agent_service import AgentService
from orovi.application.agent.agent_types import AgentPlanningError, AgentStateError
from orovi.application.ai.memory_service import MemoryService
from orovi.application.journal.journal_service import JournalService
from orovi.application.services.task_service import TaskService
from orovi.infrastructure.ai.ai_types import ChatMessage, ChatResponse
from orovi.infrastructure.ai.fake_ai_provider import FakeAIProvider
from orovi.infrastructure.database.engine import Database
from orovi.infrastructure.storage.local_table_store import LocalTableStore

PROFILE_ID = uuid.UUID("11111111-1111-1111-1111-111111111111")
OTHER_PROFILE_ID = uuid.UUID("99999999-9999-9999-9999-999999999999")
HOUSEHOLD_ID = uuid.UUID("22222222-2222-2222-2222-222222222222")


def _plan_json() -> str:
    return json.dumps(
        {
            "summary": "Set up the week.",
            "steps": [
                {
                    "title": "Create the planning task",
                    "tool": "create_task",
                    "arguments": {"title": "Plan the week", "priority": "high"},
                    "rationale": "Gives the week a spine.",
                },
                {
                    "title": "Log the plan",
                    "tool": "append_journal",
                    "arguments": {"content": "Hermes set up the week."},
                    "rationale": "Keeps a record.",
                },
            ],
        }
    )


def _fake_provider(content: str) -> FakeAIProvider:
    return FakeAIProvider(
        canned_response=ChatResponse(
            model="test-model",
            message=ChatMessage(role="assistant", content=content),
        )
    )


@pytest.fixture
async def agent_env(tmp_path: Path) -> AsyncIterator[dict]:
    database = Database(f"sqlite:///{tmp_path / 'agent.sqlite'}")
    database.create_tables()
    store = LocalTableStore(database)

    await store.insert(
        "profiles",
        {
            "id": PROFILE_ID,
            "email": "agent@orovi.test",
            "display_name": "Agent Tester",
            "role": "member",
            "household_id": HOUSEHOLD_ID,
        },
    )

    yield {
        "database": database,
        "store": store,
        "services": {
            "store": store,
            "task_service": TaskService(store),
            "journal_service": JournalService(primary_store=store, database=database),
            "memory_service": MemoryService(store),
        },
    }
    database.drop_tables()


def _service(env: dict, content: str) -> AgentService:
    return AgentService(
        store=env["store"],
        ai_provider=_fake_provider(content),
        services=env["services"],
        default_model="test-model",
    )


@pytest.mark.asyncio
async def test_manual_run_plans_but_waits_for_approval(agent_env: dict) -> None:
    service = _service(agent_env, _plan_json())
    run = await service.create_run(PROFILE_ID, goal="Plan my week", household_id=HOUSEHOLD_ID)

    assert run["status"] == "awaiting_approval"
    assert run["plan_summary"] == "Set up the week."
    assert len(run["steps"]) == 2
    # Nothing has been written yet — approval is the gate.
    assert list(await agent_env["store"].list("tasks")) == []


@pytest.mark.asyncio
async def test_approve_executes_every_step(agent_env: dict) -> None:
    service = _service(agent_env, _plan_json())
    run = await service.create_run(PROFILE_ID, goal="Plan my week", household_id=HOUSEHOLD_ID)

    approved = await service.approve_run(PROFILE_ID, uuid.UUID(str(run["id"])))
    assert approved is not None
    assert approved["status"] == "completed"
    assert all(step["status"] == "completed" for step in approved["steps"])

    tasks = list(await agent_env["store"].list("tasks"))
    assert len(tasks) == 1
    assert tasks[0]["title"] == "Plan the week"


@pytest.mark.asyncio
async def test_auto_run_executes_immediately(agent_env: dict) -> None:
    service = _service(agent_env, _plan_json())
    run = await service.create_run(
        PROFILE_ID,
        goal="Plan my week",
        household_id=HOUSEHOLD_ID,
        autonomy="auto",
    )
    assert run["status"] == "completed"
    assert "Plan the week" in (run["result_summary"] or "")
    assert len(list(await agent_env["store"].list("tasks"))) == 1


@pytest.mark.asyncio
async def test_bad_plan_fails_closed(agent_env: dict) -> None:
    service = _service(agent_env, "I'm not sure what you mean.")
    with pytest.raises(AgentPlanningError):
        await service.create_run(PROFILE_ID, goal="do the thing", household_id=HOUSEHOLD_ID)

    runs = await service.list_runs(PROFILE_ID)
    assert runs[0]["status"] == "failed"
    assert runs[0]["error"]


@pytest.mark.asyncio
async def test_cancel_skips_pending_steps(agent_env: dict) -> None:
    service = _service(agent_env, _plan_json())
    run = await service.create_run(PROFILE_ID, goal="Plan my week", household_id=HOUSEHOLD_ID)

    cancelled = await service.cancel_run(PROFILE_ID, uuid.UUID(str(run["id"])))
    assert cancelled is not None
    assert cancelled["status"] == "cancelled"
    assert all(step["status"] == "skipped" for step in cancelled["steps"])
    assert list(await agent_env["store"].list("tasks")) == []


@pytest.mark.asyncio
async def test_runs_are_scoped_to_the_owner(agent_env: dict) -> None:
    service = _service(agent_env, _plan_json())
    run = await service.create_run(PROFILE_ID, goal="Plan my week", household_id=HOUSEHOLD_ID)

    assert await service.get_run(OTHER_PROFILE_ID, uuid.UUID(str(run["id"]))) is None
    assert await service.list_runs(OTHER_PROFILE_ID) == []


@pytest.mark.asyncio
async def test_one_failing_step_does_not_abort_the_run(agent_env: dict) -> None:
    bad_then_good = json.dumps(
        {
            "summary": "Mixed bag.",
            "steps": [
                {
                    "title": "This one breaks",
                    "tool": "complete_task",
                    "arguments": {"title_match": "does not exist"},
                },
                {
                    "title": "This one works",
                    "tool": "create_task",
                    "arguments": {"title": "Survivor task"},
                },
            ],
        }
    )
    service = _service(agent_env, bad_then_good)
    run = await service.create_run(
        PROFILE_ID, goal="try things", household_id=HOUSEHOLD_ID, autonomy="auto"
    )

    statuses = {step["title"]: step["status"] for step in run["steps"]}
    assert statuses["This one breaks"] == "failed"
    assert statuses["This one works"] == "completed"
    assert run["status"] == "completed"
    assert len(list(await agent_env["store"].list("tasks"))) == 1


@pytest.mark.asyncio
async def test_approving_a_finished_run_is_rejected(agent_env: dict) -> None:
    service = _service(agent_env, _plan_json())
    run = await service.create_run(
        PROFILE_ID, goal="Plan my week", household_id=HOUSEHOLD_ID, autonomy="auto"
    )
    with pytest.raises(AgentStateError):
        await service.approve_run(PROFILE_ID, uuid.UUID(str(run["id"])))
