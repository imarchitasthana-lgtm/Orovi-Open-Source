"""Typed vocabulary for the Hermes agent.

Hermes is the user's in-app agent: the user describes an outcome, the
agent turns it into a short list of concrete steps, and each step calls
exactly one *tool* against the user's own Orovi data. These dataclasses
are the internal contract between the planner, the tool registry, and
the service that persists a run.

Nothing here touches storage or the AI provider — this module is pure
vocabulary so it can be imported from anywhere without a cycle.
"""

from __future__ import annotations

import uuid
from dataclasses import dataclass, field
from typing import Any

# ---------------------------------------------------------------------------
# Errors
# ---------------------------------------------------------------------------


class AgentError(Exception):
    """Base class for every fail-closed error in the agent layer."""


class AgentPlanningError(AgentError):
    """The planner could not turn the goal into a usable plan.

    Raised when the model returns something that is not valid JSON, or
    JSON that does not match the plan contract. Callers surface this as
    ``agent_planning_failed`` — never as a silent empty plan, because a
    user who delegated work must be told the agent could not start.
    """


class AgentToolError(AgentError):
    """A tool rejected its arguments or failed while executing.

    Raised by concrete tools. The service records the message on the
    step and moves on so one bad step cannot abort a whole run.
    """


class AgentStateError(AgentError):
    """The requested transition is not legal for the run's status.

    e.g. executing a run that was never approved, or approving a run
    that already completed.
    """


# ---------------------------------------------------------------------------
# Plan shapes
# ---------------------------------------------------------------------------


@dataclass(frozen=True)
class PlannedStep:
    """One step in a plan — a single tool call with its reasoning.

    ``tool`` is ``None`` for a purely narrative step (the planner is
    allowed to emit a step that only explains something); such a step
    completes immediately without touching any tool.
    """

    title: str
    tool: str | None = None
    arguments: dict[str, Any] = field(default_factory=dict)
    rationale: str | None = None


@dataclass(frozen=True)
class Plan:
    """The planner's output: a one-line summary plus ordered steps."""

    summary: str
    steps: list[PlannedStep]


@dataclass(frozen=True)
class ToolOutcome:
    """What a tool returns after running successfully.

    ``summary`` is the human-readable line shown in the run timeline
    ("Created task 'Draft the launch post'"); ``data`` is the structured
    payload persisted for auditability.
    """

    summary: str
    data: dict[str, Any] = field(default_factory=dict)


@dataclass(frozen=True)
class StepResult:
    """The service's record of executing one step."""

    step_index: int
    status: str
    summary: str
    data: dict[str, Any] = field(default_factory=dict)
    error: str | None = None


@dataclass(frozen=True)
class ToolContext:
    """The ambient state a tool is allowed to read.

    Tools never receive the raw principal; they receive exactly the two
    identifiers they may write under, so a tool can never widen its own
    scope. ``services`` carries the already-constructed application
    services (task/journal/memory) so tools do not reach into the DI
    container themselves.
    """

    profile_id: uuid.UUID
    household_id: uuid.UUID | None
    services: dict[str, Any] = field(default_factory=dict)
