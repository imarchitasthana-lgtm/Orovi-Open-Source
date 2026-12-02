"""Hermes tools — the only things the agent is allowed to do.

Every tool is a small, auditable function over the user's own Orovi
data. The registry exists for three reasons:

1. **Safety.** The model can only name a tool that is registered here.
   Unknown tool names fail closed with :class:`AgentToolError`; there is
   no reflection and no ``eval``.
2. **Discoverability.** :meth:`ToolRegistry.catalog` renders a compact
   function catalog that is injected into the planner prompt, so the
   plan the model emits names real tools with real arguments.
3. **Auditability.** Tools return structured :class:`ToolOutcome`
   payloads that the service persists on the step row, so the run
   history shows exactly what happened.

Tools are deliberately *narrow*: they can create and complete the
user's own tasks, append to today's journal, and store a memory. They
cannot delete anything, cannot touch another profile, and cannot reach
the network.
"""

from __future__ import annotations

import uuid
from collections.abc import Awaitable, Callable
from datetime import datetime
from typing import Any

from orovi.application.agent.agent_types import AgentToolError, ToolContext, ToolOutcome

# Memory categories the AI memory table accepts (mirrors the ORM
# ``MemoryCategory`` check constraint). Kept as a tuple, not imported
# from the ORM, so the application layer never depends on the schema.
MEMORY_CATEGORIES: tuple[str, ...] = (
    "goal",
    "routine",
    "habit",
    "book",
    "school",
    "sport",
    "business",
    "project",
    "deadline",
    "preference",
    "family",
)

TASK_PRIORITIES: tuple[str, ...] = ("low", "medium", "high", "urgent")

TASK_TYPES: tuple[str, ...] = (
    "homework",
    "reading",
    "business",
    "project",
    "exercise",
    "chore",
    "appointment",
    "personal",
)


class ToolSpec:
    """Static metadata for one tool.

    ``parameters`` is a JSON-schema-shaped object (type / properties /
    required) so it renders directly into the planner prompt and reads
    like an OpenAI function definition.
    """

    def __init__(
        self,
        *,
        name: str,
        description: str,
        parameters: dict[str, Any],
        mutating: bool = True,
    ) -> None:
        self.name = name
        self.description = description
        self.parameters = parameters
        self.mutating = mutating


class ToolRegistry:
    """The catalogue of tools Hermes may call, plus their implementations.

    Args:
        context: the ambient :class:`ToolContext` (profile + household +
            constructed application services) for the run being executed.
    """

    def __init__(self, context: ToolContext) -> None:
        self._ctx = context
        self._specs: dict[str, ToolSpec] = {}
        self._impls: dict[str, Callable[[dict[str, Any]], Awaitable[ToolOutcome]]] = {}
        self._register_all()

    # ---- public surface -------------------------------------------------

    def specs(self) -> list[ToolSpec]:
        """Return the registered tools, alphabetical for stable prompts."""

        return [self._specs[name] for name in sorted(self._specs)]

    def has(self, name: str) -> bool:
        return name in self._specs

    def catalog(self) -> str:
        """Render the tool catalog as planner prompt text.

        Deliberately a compact, deterministic block (name, argument
        names, one-line description) rather than raw JSON — small local
        models follow numbered argument lists more reliably than nested
        schemas, and the prompt stays cheap to rebuild per run.
        """

        lines: list[str] = []
        for spec in self.specs():
            params = spec.parameters.get("properties", {})
            required = set(spec.parameters.get("required", []))
            arg_bits = [
                f"{name}{'' if name in required else '?'}:{meta.get('type', 'string')}"
                for name, meta in params.items()
            ]
            lines.append(f"- {spec.name}({', '.join(arg_bits)}) — {spec.description}")
        return "\n".join(lines)

    async def execute(self, name: str, arguments: dict[str, Any]) -> ToolOutcome:
        """Run one tool by name. Unknown tools fail closed."""

        if name not in self._impls:
            raise AgentToolError(
                f"Unknown tool '{name}'. Available tools: {', '.join(sorted(self._specs))}."
            )
        if not isinstance(arguments, dict):
            raise AgentToolError(f"Arguments for '{name}' must be an object.")
        return await self._impls[name](arguments)

    # ---- registration ---------------------------------------------------

    def _register(
        self,
        spec: ToolSpec,
        impl: Callable[[dict[str, Any]], Awaitable[ToolOutcome]],
    ) -> None:
        self._specs[spec.name] = spec
        self._impls[spec.name] = impl

    def _register_all(self) -> None:
        self._register(
            ToolSpec(
                name="read_workspace",
                description=(
                    "Read samples from your tasks, goals, calendar, notes, projects, "
                    "reading, habits, focus and health, respecting privacy settings."
                ),
                mutating=False,
                parameters={"type": "object", "properties": {"query": {"type": "string"}}},
            ),
            self._read_workspace,
        )
        self._register(
            ToolSpec(
                name="create_task",
                description="Create one task for the user, with optional subtasks.",
                mutating=True,
                parameters={
                    "type": "object",
                    "properties": {
                        "title": {"type": "string"},
                        "description": {"type": "string"},
                        "task_type": {"type": "string"},
                        "priority": {"type": "string"},
                        "estimated_minutes": {"type": "integer"},
                        "deadline": {"type": "string"},
                        "subtasks": {"type": "array"},
                    },
                    "required": ["title"],
                },
            ),
            self._create_task,
        )
        self._register(
            ToolSpec(
                name="complete_task",
                description="Mark one of the user's existing tasks as completed.",
                mutating=True,
                parameters={
                    "type": "object",
                    "properties": {
                        "title_match": {"type": "string"},
                        "task_id": {"type": "string"},
                    },
                    "required": [],
                },
            ),
            self._complete_task,
        )
        self._register(
            ToolSpec(
                name="list_tasks",
                description="Read the user's tasks so the plan can reference real work.",
                mutating=False,
                parameters={
                    "type": "object",
                    "properties": {
                        "status": {"type": "string"},
                        "limit": {"type": "integer"},
                    },
                    "required": [],
                },
            ),
            self._list_tasks,
        )
        self._register(
            ToolSpec(
                name="append_journal",
                description="Append a short note to today's journal entry.",
                mutating=True,
                parameters={
                    "type": "object",
                    "properties": {"content": {"type": "string"}},
                    "required": ["content"],
                },
            ),
            self._append_journal,
        )
        self._register(
            ToolSpec(
                name="remember",
                description="Store a durable fact about the user in long-term memory.",
                mutating=True,
                parameters={
                    "type": "object",
                    "properties": {
                        "category": {"type": "string"},
                        "key": {"type": "string"},
                        "value": {"type": "string"},
                        "importance": {"type": "integer"},
                    },
                    "required": ["category", "key", "value"],
                },
            ),
            self._remember,
        )
        # ---- Coach Tools (Proactive AI) ----
        self._register(
            ToolSpec(
                name="get_morning_briefing",
                description="Get proactive morning briefing: 3 priorities, 1 focus block, 1 next action.",  # noqa: E501
                mutating=False,
                parameters={"type": "object", "properties": {}},
            ),
            self._get_morning_briefing,
        )
        self._register(
            ToolSpec(
                name="get_weekly_review",
                description="Get weekly review: completed tasks, goal progress, insights, next week focus.",  # noqa: E501
                mutating=False,
                parameters={"type": "object", "properties": {}},
            ),
            self._get_weekly_review,
        )
        self._register(
            ToolSpec(
                name="get_next_step",
                description="Get single clear next action (optionally for a specific goal).",
                mutating=False,
                parameters={
                    "type": "object",
                    "properties": {"goal_id": {"type": "string"}},
                    "required": [],
                },
            ),
            self._get_next_step,
        )
        self._register(
            ToolSpec(
                name="breakdown_task",
                description="Break a task into 5 micro-steps (ADHD-friendly).",
                mutating=False,
                parameters={
                    "type": "object",
                    "properties": {"task_title": {"type": "string"}},
                    "required": ["task_title"],
                },
            ),
            self._breakdown_task,
        )
        self._register(
            ToolSpec(
                name="start_body_double",
                description="Start a body doubling session: focus companionship for N minutes.",
                mutating=False,
                parameters={
                    "type": "object",
                    "properties": {
                        "duration_minutes": {"type": "integer", "minimum": 5, "maximum": 120},
                        "task_context": {"type": "string"},
                    },
                    "required": [],
                },
            ),
            self._start_body_double,
        )
        self._register(
            ToolSpec(
                name="check_stuck",
                description="Check if user is stuck in a focus session and get a supportive nudge.",
                mutating=False,
                parameters={"type": "object", "properties": {}},
            ),
            self._check_stuck,
        )
        self._register(
            ToolSpec(
                name="celebrate_progress",
                description="Detect and celebrate milestones (goal 80%+, task streaks).",
                mutating=False,
                parameters={"type": "object", "properties": {}},
            ),
            self._celebrate_progress,
        )
        self._register(
            ToolSpec(
                name="low_tech_help",
                description="Simple help for overwhelmed users: one plain-language answer.",
                mutating=False,
                parameters={
                    "type": "object",
                    "properties": {"question": {"type": "string"}},
                    "required": ["question"],
                },
            ),
            self._low_tech_help,
        )
        self._register(
            ToolSpec(
                name="get_context_summary",
                description="Get current context summary: priorities, goals, active focus, distractions.",  # noqa: E501
                mutating=False,
                parameters={"type": "object", "properties": {}},
            ),
            self._get_context_summary,
        )

    # ---- helpers --------------------------------------------------------

    def _service(self, name: str) -> Any:
        service = self._ctx.services.get(name)
        if service is None:
            raise AgentToolError(
                f"The '{name}' service is not available on this hub, so this step cannot run."
            )
        return service

    async def _resolve_household_id(self) -> uuid.UUID:
        """Return the household to file new rows under.

        A hub device token may not carry a household, so fall back to
        the profile's own row. Failing closed here is better than
        creating a task that belongs to nobody.
        """

        if self._ctx.household_id is not None:
            return self._ctx.household_id
        store = self._service("store")
        profile = await store.get("profiles", self._ctx.profile_id)
        household = profile.get("household_id") if profile else None
        if household is None:
            raise AgentToolError("No household is associated with this profile.")
        return uuid.UUID(str(household))

    # ---- implementations ------------------------------------------------

    async def _create_task(self, arguments: dict[str, Any]) -> ToolOutcome:
        from orovi.application.dto.task_dto import SubtaskCreate, TaskCreate
        from orovi.infrastructure.database.models.all_models import TaskType

        title = str(arguments.get("title") or "").strip()
        if not title:
            raise AgentToolError("create_task requires a non-empty 'title'.")

        raw_type = str(arguments.get("task_type") or "personal").strip().lower()
        task_type = raw_type if raw_type in TASK_TYPES else "personal"

        raw_priority = str(arguments.get("priority") or "medium").strip().lower()
        priority = raw_priority if raw_priority in TASK_PRIORITIES else "medium"

        deadline: datetime | None = None
        raw_deadline = arguments.get("deadline")
        if raw_deadline:
            try:
                deadline = datetime.fromisoformat(str(raw_deadline))
            except ValueError as exc:
                raise AgentToolError(
                    f"'deadline' must be an ISO-8601 datetime, got {raw_deadline!r}."
                ) from exc

        estimated: int | None = None
        if arguments.get("estimated_minutes") is not None:
            try:
                estimated = int(arguments["estimated_minutes"])
            except (TypeError, ValueError) as exc:
                raise AgentToolError("'estimated_minutes' must be an integer.") from exc

        raw_subtasks = arguments.get("subtasks") or []
        if isinstance(raw_subtasks, str):
            raw_subtasks = [raw_subtasks]
        subtasks = [
            SubtaskCreate(title=str(item).strip(), sort_order=index)
            for index, item in enumerate(raw_subtasks)
            if str(item).strip()
        ]

        payload = TaskCreate(
            title=title[:200],
            description=(str(arguments["description"]) if arguments.get("description") else None),
            task_type=TaskType(task_type),
            priority=priority,
            deadline=deadline,
            estimated_minutes=estimated,
            subtasks=subtasks,
        )

        task_service = self._service("task_service")
        household_id = await self._resolve_household_id()
        task = await task_service.create_task(
            payload,
            creator_id=self._ctx.profile_id,
            household_id=household_id,
        )
        return ToolOutcome(
            summary=f"Created task “{task['title']}”.",
            data={
                "task_id": str(task["id"]),
                "title": task["title"],
                "priority": task.get("priority"),
                "subtask_count": len(task.get("subtasks") or []),
            },
        )

    async def _list_tasks(self, arguments: dict[str, Any]) -> ToolOutcome:
        task_service = self._service("task_service")
        rows = await task_service.list_tasks(self._ctx.profile_id)

        status = str(arguments.get("status") or "open").strip().lower()
        if status in {"open", "pending", "in_progress", ""}:
            rows = [r for r in rows if r.get("status") in {"pending", "in_progress"}]
        elif status != "all":
            rows = [r for r in rows if r.get("status") == status]

        try:
            limit = int(arguments.get("limit") or 25)
        except (TypeError, ValueError):
            limit = 25
        rows = rows[: max(1, min(limit, 100))]

        return ToolOutcome(
            summary=f"Read {len(rows)} task(s).",
            data={
                "tasks": [
                    {
                        "id": str(r["id"]),
                        "title": r["title"],
                        "status": r.get("status"),
                        "priority": r.get("priority"),
                    }
                    for r in rows
                ]
            },
        )

    async def _complete_task(self, arguments: dict[str, Any]) -> ToolOutcome:
        task_service = self._service("task_service")
        rows = await task_service.list_tasks(self._ctx.profile_id)

        target: dict[str, Any] | None = None
        raw_id = arguments.get("task_id")
        if raw_id:
            try:
                target_id = uuid.UUID(str(raw_id))
            except ValueError as exc:
                raise AgentToolError(f"'task_id' must be a UUID, got {raw_id!r}.") from exc
            target = next((r for r in rows if str(r["id"]) == str(target_id)), None)

        if target is None:
            needle = str(arguments.get("title_match") or "").strip().lower()
            if not needle:
                raise AgentToolError("complete_task needs 'task_id' or 'title_match'.")
            matches = [r for r in rows if needle in str(r.get("title", "")).lower()]
            if not matches:
                raise AgentToolError(f"No task matches “{arguments.get('title_match')}”.")
            # Deterministic pick: shortest title wins, then oldest id.
            target = sorted(matches, key=lambda r: (len(str(r["title"])), str(r["id"])))[0]

        from orovi.application.dto.task_dto import TaskUpdate

        updated = await task_service.update_task(
            uuid.UUID(str(target["id"])),
            TaskUpdate(title=None, status="completed", progress_percent=100),
            self._ctx.profile_id,
        )
        if updated is None:
            raise AgentToolError("That task could not be updated.")

        return ToolOutcome(
            summary=f"Completed task “{updated['title']}”.",
            data={"task_id": str(updated["id"]), "title": updated["title"]},
        )

    async def _read_workspace(self, arguments: dict[str, Any]) -> ToolOutcome:
        import json

        from orovi.application.ai.workspace_context import WorkspaceContext

        content = await WorkspaceContext(self._service("store")).build(
            self._ctx.profile_id, str(arguments.get("query", ""))[:500]
        )
        return ToolOutcome(
            summary="Read permitted workspace samples."
            if content
            else "Saved workspace context is disabled.",
            data=json.loads(content) if content else {"status": "excluded"},
        )

    async def _append_journal(self, arguments: dict[str, Any]) -> ToolOutcome:
        content = str(arguments.get("content") or "").strip()
        if not content:
            raise AgentToolError("append_journal requires non-empty 'content'.")

        from orovi.application.services.preference_service import PreferenceService

        if not await PreferenceService(self._service("store")).journal_ai_allowed(
            self._ctx.profile_id
        ):
            raise AgentToolError("AI access to journals is turned off in your privacy settings.")
        journal = self._service("journal_service")
        entry = await journal.get_or_create_today(self._ctx.profile_id)
        existing = str(entry.get("content") or "").strip()
        merged = f"{existing}\n\n{content}" if existing else content

        saved = await journal.save_full(
            profile_id=self._ctx.profile_id,
            entry_id=uuid.UUID(str(entry["id"])),
            content=merged,
            client_revision_id=int(entry.get("revision_id") or 0),
        )
        return ToolOutcome(
            summary="Added the note to today's journal.",
            data={
                "entry_id": str(saved["id"]),
                "revision_id": saved.get("revision_id"),
            },
        )

    async def _remember(self, arguments: dict[str, Any]) -> ToolOutcome:
        category = str(arguments.get("category") or "").strip().lower()
        if category not in MEMORY_CATEGORIES:
            raise AgentToolError(f"'category' must be one of: {', '.join(MEMORY_CATEGORIES)}.")
        key = str(arguments.get("key") or "").strip()
        if not key:
            raise AgentToolError("remember requires a non-empty 'key'.")
        value = arguments.get("value")
        if value is None or str(value).strip() == "":
            raise AgentToolError("remember requires a non-empty 'value'.")

        try:
            importance = int(arguments.get("importance") or 5)
        except (TypeError, ValueError):
            importance = 5
        importance = max(1, min(importance, 10))

        memory = self._service("memory_service")
        row = await memory.store(
            self._ctx.profile_id,
            category=category,
            key=key[:80],
            value={"text": str(value)},
            importance=importance,
        )
        return ToolOutcome(
            summary=f"Remembered {category}: {key}.",
            data={"memory_id": str(row["id"]), "category": category, "key": key},
        )

    # ---- Coach Tool Implementations ----

    def _get_coach_service(self) -> Any:
        """Get the coach service from context services."""
        coach = self._ctx.services.get("coach_service")
        if coach is None:
            raise AgentToolError("Coach service is not available on this hub.")
        return coach

    async def _get_morning_briefing(self, arguments: dict[str, Any]) -> ToolOutcome:
        coach = self._get_coach_service()
        response = await coach.morning_briefing(self._ctx.profile_id)
        return ToolOutcome(
            summary="Generated morning briefing.",
            data={
                "content": response.content,
                "next_action": response.next_action,
                "citations": response.citations,
                "persona": response.persona.value
                if hasattr(response.persona, "value")
                else str(response.persona),
            },
        )

    async def _get_weekly_review(self, arguments: dict[str, Any]) -> ToolOutcome:
        coach = self._get_coach_service()
        response = await coach.weekly_review(self._ctx.profile_id)
        return ToolOutcome(
            summary="Generated weekly review.",
            data={
                "content": response.content,
                "next_action": response.next_action,
                "citations": response.citations,
                "persona": response.persona.value
                if hasattr(response.persona, "value")
                else str(response.persona),
            },
        )

    async def _get_next_step(self, arguments: dict[str, Any]) -> ToolOutcome:
        coach = self._get_coach_service()
        goal_id = arguments.get("goal_id")
        goal_uuid = uuid.UUID(goal_id) if goal_id else None
        response = await coach.next_step(self._ctx.profile_id, goal_uuid)
        return ToolOutcome(
            summary="Generated next step.",
            data={
                "content": response.content,
                "next_action": response.next_action,
                "citations": response.citations,
            },
        )

    async def _breakdown_task(self, arguments: dict[str, Any]) -> ToolOutcome:
        coach = self._get_coach_service()
        task_title = str(arguments.get("task_title") or "").strip()
        if not task_title:
            raise AgentToolError("breakdown_task requires a non-empty 'task_title'.")
        response = await coach.breakdown_task(self._ctx.profile_id, task_title)
        return ToolOutcome(
            summary=f"Broke down task: {task_title}",
            data={
                "content": response.content,
                "next_action": response.next_action,
                "citations": response.citations,
                "original_task": task_title,
            },
        )

    async def _start_body_double(self, arguments: dict[str, Any]) -> ToolOutcome:
        coach = self._get_coach_service()
        duration = int(arguments.get("duration_minutes") or 25)
        task_context = arguments.get("task_context")
        response = await coach.body_double_session(self._ctx.profile_id, duration, task_context)
        return ToolOutcome(
            summary=f"Started {duration}-minute body doubling session.",
            data={
                "content": response.content,
                "next_action": response.next_action,
                "citations": response.citations,
                "duration_minutes": duration,
                "task_context": task_context,
                "check_in_at_minute": duration // 2,
            },
        )

    async def _check_stuck(self, arguments: dict[str, Any]) -> ToolOutcome:
        coach = self._get_coach_service()
        response = await coach.stuck_nudge(self._ctx.profile_id)
        if response is None:
            return ToolOutcome(
                summary="User is not currently stuck.",
                data={"stuck": False},
            )
        return ToolOutcome(
            summary="Generated stuck nudge.",
            data={
                "content": response.content,
                "next_action": response.next_action,
                "citations": response.citations,
                "stuck": True,
            },
        )

    async def _celebrate_progress(self, arguments: dict[str, Any]) -> ToolOutcome:
        coach = self._get_coach_service()
        response = await coach.celebrate_progress(self._ctx.profile_id)
        if response is None:
            return ToolOutcome(
                summary="No milestone to celebrate at this time.",
                data={"milestone": False},
            )
        return ToolOutcome(
            summary="Generated celebration.",
            data={
                "content": response.content,
                "next_action": response.next_action,
                "citations": response.citations,
                "milestone": True,
            },
        )

    async def _low_tech_help(self, arguments: dict[str, Any]) -> ToolOutcome:
        coach = self._get_coach_service()
        question = str(arguments.get("question") or "What should I do now?").strip()
        response = await coach.low_tech_simple(self._ctx.profile_id, question)
        return ToolOutcome(
            summary="Generated simple help response.",
            data={
                "content": response.content,
                "next_action": response.next_action,
                "citations": response.citations,
            },
        )

    async def _get_context_summary(self, arguments: dict[str, Any]) -> ToolOutcome:
        coach = self._get_coach_service()
        summary = await coach.get_context_summary(self._ctx.profile_id)
        return ToolOutcome(
            summary="Generated context summary.",
            data=summary,
        )


def tool_catalog() -> str:
    """Render the tool catalog without needing an execution context.

    The planner needs the catalog *before* there is a run to execute;
    this helper builds a throwaway registry (whose spec registration
    does not touch any service) so the prompt and the executor can never
    disagree about which tools exist.
    """

    return ToolRegistry(
        ToolContext(profile_id=uuid.UUID(int=0), household_id=None, services={})
    ).catalog()
