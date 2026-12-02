"""AgentService — the orchestration behind the Hermes agent.

A *run* moves through a small, explicit state machine::

    planning ──▶ awaiting_approval ──approve──▶ running ──▶ completed
        │                │                                 └▶ failed
        │                └──reject──▶ cancelled
        └──(autonomy=auto)──▶ running

The service is the only writer of ``agent_tasks`` / ``agent_steps``. It
owns three responsibilities:

* **Planning** — one non-streaming chat call whose reply the planner
  parser turns into a :class:`Plan`, then persisted one step per row.
* **Executing** — replay the persisted steps through the tool registry,
  recording the outcome (or the failure) on each step. One failing step
  never aborts the run; it is recorded and the rest continue.
* **Reporting** — a terminal summary assembled from the step outcomes,
  so the UI never has to re-derive what happened.

Everything fails closed: an unparseable plan leaves the run in
``failed`` with a readable reason rather than a half-built plan.
"""

from __future__ import annotations

import uuid
from collections.abc import Callable
from datetime import UTC, datetime
from typing import Any

from orovi.application.agent.agent_prompts import (
    MAX_STEPS,
    build_planner_messages,
    parse_plan,
)
from orovi.application.agent.agent_tools import ToolRegistry, tool_catalog
from orovi.application.agent.agent_types import (
    AgentPlanningError,
    AgentStateError,
    AgentToolError,
    ToolContext,
)
from orovi.infrastructure.ai.ai_provider import AIProvider
from orovi.infrastructure.ai.ai_types import (
    AIError,
    ChatMessage,
    ChatRequest,
    ChatResponse,
)
from orovi.infrastructure.storage.table_store import TableStore

TASK_TABLE = "agent_tasks"
STEP_TABLE = "agent_steps"

# Statuses from which a run may still be executed.
_APPROVABLE = {"awaiting_approval", "planning"}
_TERMINAL = {"completed", "failed", "cancelled"}


class AgentService:
    """Application service for the Hermes agent."""

    def __init__(
        self,
        *,
        store: TableStore,
        ai_provider: AIProvider,
        services: dict[str, Any],
        default_model: str = "",
        provider_for_model: Callable[[str], AIProvider] | None = None,
        settings_service: Any | None = None,
        max_steps: int = MAX_STEPS,
    ) -> None:
        self._store = store
        self._provider = ai_provider
        self._provider_for_model = provider_for_model or (lambda _model: ai_provider)
        self._services = services
        self._default_model = default_model
        self._settings_service = settings_service
        self._max_steps = max_steps

    # ---- creation -------------------------------------------------------

    async def create_run(
        self,
        profile_id: uuid.UUID,
        *,
        goal: str,
        household_id: uuid.UUID | None = None,
        title: str | None = None,
        autonomy: str = "manual",
        context_note: str | None = None,
    ) -> dict[str, Any]:
        """Plan a goal. Returns the persisted run (with ``steps`` attached).

        ``autonomy == "auto"`` executes immediately; ``manual`` (the
        default) stops at ``awaiting_approval`` so the user sees the plan
        before anything is written.
        """

        cleaned_goal = (goal or "").strip()
        if not cleaned_goal:
            raise AgentPlanningError("Tell Hermes what you want done.")

        run = await self._store.insert(
            TASK_TABLE,
            {
                "profile_id": profile_id,
                "household_id": household_id,
                "title": (title or cleaned_goal)[:200],
                "goal": cleaned_goal,
                "status": "planning",
                "autonomy": autonomy if autonomy in {"manual", "auto"} else "manual",
                "plan_summary": None,
                "result_summary": None,
                "model": None,
                "error": None,
            },
        )
        run_id = uuid.UUID(str(run["id"]))

        try:
            plan = await self._plan(
                profile_id,
                goal=cleaned_goal,
                context_note=context_note,
            )
        except AgentPlanningError as exc:
            await self._store.update(
                TASK_TABLE,
                run_id,
                {"status": "failed", "error": str(exc)},
            )
            raise

        step_rows: list[dict[str, Any]] = []
        for index, step in enumerate(plan.steps[: self._max_steps]):
            row = await self._store.insert(
                STEP_TABLE,
                {
                    "agent_task_id": run_id,
                    "step_index": index,
                    "title": step.title,
                    "rationale": step.rationale,
                    "tool": step.tool,
                    "arguments": step.arguments,
                    "status": "pending",
                    "result": None,
                    "error": None,
                    "started_at": None,
                    "finished_at": None,
                },
            )
            step_rows.append(row)

        model_name = await self._resolve_model(profile_id)
        status = "running" if run["autonomy"] == "auto" else "awaiting_approval"
        run = (
            await self._store.update(
                TASK_TABLE,
                run_id,
                {
                    "status": status,
                    "plan_summary": plan.summary,
                    "model": model_name,
                },
            )
            or run
        )

        if status == "running":
            run = await self._execute(run, step_rows)

        run["steps"] = await self.list_steps(run_id)
        return run

    # ---- reads ----------------------------------------------------------

    async def list_runs(
        self,
        profile_id: uuid.UUID,
        *,
        limit: int = 50,
    ) -> list[dict[str, Any]]:
        rows = list(await self._store.list(TASK_TABLE, filters={"profile_id": profile_id}))
        rows.sort(key=lambda r: _sort_key(r), reverse=True)
        return rows[: max(1, min(limit, 200))]

    async def get_run(
        self,
        profile_id: uuid.UUID,
        run_id: uuid.UUID,
        *,
        with_steps: bool = True,
    ) -> dict[str, Any] | None:
        run = await self._store.get(TASK_TABLE, run_id)
        if run is None or str(run.get("profile_id")) != str(profile_id):
            return None
        if with_steps:
            run["steps"] = await self.list_steps(run_id)
        return run

    async def list_steps(self, run_id: uuid.UUID) -> list[dict[str, Any]]:
        rows = list(await self._store.list(STEP_TABLE, filters={"agent_task_id": run_id}))
        rows.sort(key=lambda r: int(r.get("step_index") or 0))
        return rows

    # ---- transitions ----------------------------------------------------

    async def approve_run(
        self,
        profile_id: uuid.UUID,
        run_id: uuid.UUID,
    ) -> dict[str, Any] | None:
        run = await self.get_run(profile_id, run_id, with_steps=False)
        if run is None:
            return None
        status = str(run.get("status"))
        if status in _TERMINAL:
            raise AgentStateError("This run has already finished.")
        if status not in _APPROVABLE:
            raise AgentStateError("This run is already executing.")

        steps = await self.list_steps(run_id)
        run = await self._store.update(TASK_TABLE, run_id, {"status": "running", "error": None})
        if run is None:
            return None
        run = await self._execute(run, steps)
        run["steps"] = await self.list_steps(run_id)
        return run

    async def cancel_run(
        self,
        profile_id: uuid.UUID,
        run_id: uuid.UUID,
    ) -> dict[str, Any] | None:
        run = await self.get_run(profile_id, run_id, with_steps=False)
        if run is None:
            return None
        if str(run.get("status")) in _TERMINAL:
            raise AgentStateError("This run has already finished.")

        steps = await self.list_steps(run_id)
        for step in steps:
            if step.get("status") == "pending":
                await self._store.update(
                    STEP_TABLE,
                    uuid.UUID(str(step["id"])),
                    {
                        "status": "skipped",
                        "error": "Cancelled by the user.",
                    },
                )
        updated = await self._store.update(
            TASK_TABLE,
            run_id,
            {
                "status": "cancelled",
                "result_summary": "Cancelled before running.",
            },
        )
        if updated is None:
            return None
        updated["steps"] = await self.list_steps(run_id)
        return updated

    # ---- planning -------------------------------------------------------

    async def _plan(
        self,
        profile_id: uuid.UUID,
        *,
        goal: str,
        context_note: str | None,
    ) -> Any:
        model = await self._resolve_model(profile_id)
        messages = build_planner_messages(
            goal=goal,
            catalog=tool_catalog(),
            today=datetime.now(UTC).date().isoformat(),
            context_note=context_note,
        )
        request = ChatRequest(
            messages=[ChatMessage(role=role, content=content) for role, content in messages],
            model=model,
            temperature=0.2,
            max_tokens=1500,
        )
        try:
            response: ChatResponse = await self._provider_for_model(model).chat(request)
        except AIError as exc:
            raise AgentPlanningError(
                "The AI service is unavailable. Check your connection and try again."
            ) from exc
        return parse_plan(response.message.content)

    async def _resolve_model(self, profile_id: uuid.UUID) -> str:
        if self._settings_service is not None:
            try:
                row = await self._settings_service.get_or_default(profile_id)
                model = str(row.get("active_model") or "").strip()
                if model:
                    return model
            except Exception:  # noqa: BLE001 — fall back to the deployment default
                pass
        if self._default_model.strip():
            return self._default_model.strip()
        raise AgentPlanningError(
            "No AI model is configured for this hub. Pick one in Settings → AI, then try again."
        )

    # ---- execution ------------------------------------------------------

    async def _execute(
        self,
        run: dict[str, Any],
        steps: list[dict[str, Any]],
    ) -> dict[str, Any]:
        run_id = uuid.UUID(str(run["id"]))
        profile_id = uuid.UUID(str(run["profile_id"]))
        household_raw = run.get("household_id")
        household_id = uuid.UUID(str(household_raw)) if household_raw else None

        registry = ToolRegistry(
            ToolContext(
                profile_id=profile_id,
                household_id=household_id,
                services=self._services,
            )
        )

        completed = 0
        failed = 0
        highlights: list[str] = []

        for step in steps:
            step_id = uuid.UUID(str(step["id"]))
            if str(step.get("status")) != "pending":
                continue

            started = datetime.now(UTC)
            await self._store.update(
                STEP_TABLE,
                step_id,
                {"status": "running", "started_at": started},
            )

            tool = step.get("tool")
            if not tool:
                await self._store.update(
                    STEP_TABLE,
                    step_id,
                    {
                        "status": "completed",
                        "finished_at": datetime.now(UTC),
                        "result": {"summary": "Noted.", "data": {}},
                    },
                )
                completed += 1
                continue

            try:
                outcome = await registry.execute(str(tool), step.get("arguments") or {})
            except AgentToolError as exc:
                failed += 1
                await self._store.update(
                    STEP_TABLE,
                    step_id,
                    {
                        "status": "failed",
                        "finished_at": datetime.now(UTC),
                        "error": str(exc),
                    },
                )
                continue
            except Exception as exc:  # noqa: BLE001 — one bad step must not kill the run
                failed += 1
                await self._store.update(
                    STEP_TABLE,
                    step_id,
                    {
                        "status": "failed",
                        "finished_at": datetime.now(UTC),
                        "error": f"Step failed: {exc}",
                    },
                )
                continue

            completed += 1
            highlights.append(outcome.summary)
            await self._store.update(
                STEP_TABLE,
                step_id,
                {
                    "status": "completed",
                    "finished_at": datetime.now(UTC),
                    "result": {"summary": outcome.summary, "data": outcome.data},
                    "error": None,
                },
            )

        # A run is only a failure when *nothing* landed; a partial run
        # is still a completed run, with the failed steps visible on the
        # timeline.
        status = "failed" if failed and not completed else "completed"

        summary = self._summarize(completed=completed, failed=failed, highlights=highlights)
        updated = await self._store.update(
            TASK_TABLE,
            run_id,
            {"status": status, "result_summary": summary},
        )
        return updated or run

    @staticmethod
    def _summarize(*, completed: int, failed: int, highlights: list[str]) -> str:
        if not highlights and failed:
            return f"Hermes could not complete the task — {failed} step(s) failed."
        head = f"Done — {completed} step(s) completed"
        if failed:
            head += f", {failed} failed"
        head += "."
        if highlights:
            head += " " + " ".join(highlights[:4])
        return head


def _sort_key(row: dict[str, Any]) -> str:
    created = row.get("created_at")
    return created.isoformat() if isinstance(created, datetime) else str(created or "")
