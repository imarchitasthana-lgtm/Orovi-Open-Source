"""Planner prompts and the plan parser for the Hermes agent.

The planner is a single non-streaming chat call. The model is handed a
system prompt (who it is, what it may do, the strict output contract)
plus a user message (the goal and any context the user already has).
Its reply is parsed by :func:`parse_plan`, which is intentionally
forgiving about *packaging* (code fences, leading prose) and strict
about *shape* (a summary string and a list of steps with real tools).
"""

from __future__ import annotations

import json
import re
from typing import Any

from orovi.application.agent.agent_types import (
    AgentPlanningError,
    Plan,
    PlannedStep,
)

MAX_STEPS = 8

PLANNER_SYSTEM_PROMPT = """You are Hermes, the user's personal agent inside Orovi.

The user delegates an outcome to you in plain language. You turn it into
a short plan of concrete steps, then you execute those steps with the
tools below. You never claim a step happened — the tools do the work and
report back.

Rules:
- Use at most {max_steps} steps. Fewer is better. If the task is one
  action, the plan is one step.
- Every step that changes something MUST name a tool and its arguments.
  A step without a tool is only allowed when it is pure narration.
- Use the user's own words for names and titles. Do not invent facts
  about them.
- You cannot delete anything, cannot email anyone, and cannot reach the
  internet. If the goal needs that, plan the part you *can* do and say
  so in the summary.
- Today's date is {today}. Resolve relative dates ("tomorrow") against
  it and emit ISO-8601 datetimes.

Available tools:
{catalog}

Reply with ONLY a JSON object in exactly this shape:
{{
  "summary": "one sentence describing the plan",
  "steps": [
    {{
      "title": "short imperative step title",
      "tool": "tool_name or null",
      "arguments": {{ }},
      "rationale": "why this step, one short sentence"
    }}
  ]
}}

No prose before or after. No code fences. Just the JSON object.
"""


def build_planner_messages(
    *,
    goal: str,
    catalog: str,
    today: str,
    context_note: str | None = None,
) -> list[tuple[str, str]]:
    """Return ``[(role, content), ...]`` for the planner chat call."""

    system = PLANNER_SYSTEM_PROMPT.format(
        max_steps=MAX_STEPS,
        today=today,
        catalog=catalog,
    )
    user_lines = [f"The user delegated this to you:\n\n{goal}"]
    if context_note:
        user_lines.append(f"\nContext you should respect:\n{context_note}")
    user_lines.append("\nReturn the JSON plan now.")
    return [("system", system), ("user", "\n".join(user_lines))]


_FENCE_RE = re.compile(r"```(?:json)?\s*(.*?)```", re.DOTALL)


def _extract_json_blob(raw: str) -> str:
    """Best-effort extraction of a JSON object from a model reply.

    Handles the two shapes providers may produce: a bare object,
    or a fenced block. Falls back to the substring between the first
    ``{`` and the last ``}`` so a stray sentence cannot defeat parsing.
    """

    text = (raw or "").strip()
    if not text:
        raise AgentPlanningError("The planner returned an empty response.")

    fenced = _FENCE_RE.search(text)
    if fenced:
        text = fenced.group(1).strip()

    if text.startswith("{") and text.endswith("}"):
        return text

    start = text.find("{")
    end = text.rfind("}")
    if start == -1 or end == -1 or end <= start:
        raise AgentPlanningError("The planner did not return a JSON object.")
    return text[start : end + 1]


def parse_plan(raw: str) -> Plan:
    """Parse a raw planner reply into a :class:`Plan`.

    Raises :class:`AgentPlanningError` with a user-presentable message
    when the reply cannot be turned into at least one usable step.
    """

    blob = _extract_json_blob(raw)
    try:
        payload: Any = json.loads(blob)
    except json.JSONDecodeError as exc:
        raise AgentPlanningError("The planner returned malformed JSON.") from exc

    if isinstance(payload, list):
        payload = {"summary": "Here is what I'll do.", "steps": payload}
    if not isinstance(payload, dict):
        raise AgentPlanningError("The planner returned an unexpected shape.")

    raw_steps = payload.get("steps")
    if not isinstance(raw_steps, list) or not raw_steps:
        raise AgentPlanningError("The planner returned a plan with no steps.")

    steps: list[PlannedStep] = []
    for item in raw_steps[:MAX_STEPS]:
        if not isinstance(item, dict):
            continue
        title = str(item.get("title") or "").strip()
        if not title:
            continue
        tool_value = item.get("tool")
        tool = str(tool_value).strip() if tool_value else None
        if tool in {"", "null", "none"}:
            tool = None
        arguments = item.get("arguments")
        if not isinstance(arguments, dict):
            arguments = {}
        rationale = item.get("rationale")
        steps.append(
            PlannedStep(
                title=title[:200],
                tool=tool,
                arguments=arguments,
                rationale=str(rationale).strip() if rationale else None,
            )
        )

    if not steps:
        raise AgentPlanningError("The planner returned no usable steps.")

    summary = str(payload.get("summary") or "").strip() or "Here is what I'll do."
    return Plan(summary=summary[:300], steps=steps)
