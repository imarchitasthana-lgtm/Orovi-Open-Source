"""AI Coach Service — proactive, persona-aware coaching for retention.

This service implements the proactive AI features that separate stayers from leavers:
- Morning briefing: "Here's your day, 3 priorities, 1 focus block"
- Weekly review: "You completed 12/15 tasks, goal X advanced 20%"
- Stuck detection: "You've been on this task 45 min - want to break it down?"
- Celebration: "Goal 'Launch MVP' 80% complete - here's what's left"
- Next step coaching: Single clear action for time-poor users
- Task breakdown: ADHD-friendly micro-steps
- Body doubling: Focus companionship
- Low-tech mode: Plain language, no jargon, no markdown

Design principles:
- Every response ends with ONE actionable next step
- Context-rich: cites sources (goals, tasks, calendar, journal, evidence)
- Persona-aware: adapts to low-tech, ADHD, time-poor, achievement users
- Proactive: pushes insights, doesn't wait for chat
"""

from __future__ import annotations

import contextlib
import json
import uuid
from dataclasses import dataclass, field
from datetime import UTC, datetime, timedelta
from enum import StrEnum
from typing import Any

from orovi.application.ai.workspace_context import WorkspaceContext
from orovi.application.services.growth_service import GrowthService
from orovi.application.services.preference_service import PreferenceService
from orovi.infrastructure.ai.ai_provider import AIProvider
from orovi.infrastructure.ai.ai_types import ChatMessage, ChatRequest, ChatResponse
from orovi.infrastructure.storage.table_store import TableStore


class UserPersona(StrEnum):
    """Detected user persona for adaptive coaching."""

    LOW_TECH = "low_tech"  # Intimidated by tech, needs plain language
    ADHD = "adhd"  # Needs proactive nudges, body doubling, micro-steps
    TIME_POOR = "time_poor"  # Needs 30-second briefings, not conversations
    ACHIEVEMENT = "achievement"  # Wants progress visibility, goal tracking
    STANDARD = "standard"  # Default balanced experience


class CoachingMode(StrEnum):
    """Coaching interaction modes."""

    PROACTIVE_BRIEFING = "proactive_briefing"  # Morning/weekly push
    REACTIVE_CHAT = "reactive_chat"  # User-initiated
    NEXT_STEP = "next_step"  # Single action for time-poor
    BREAKDOWN = "breakdown"  # Task → micro-steps
    BODY_DOUBLE = "body_double"  # Focus companionship
    STUCK_NUDGE = "stuck_nudge"  # Proactive stuck detection
    CELEBRATION = "celebration"  # Progress acknowledgment
    LOW_TECH_SIMPLE = "low_tech_simple"  # "What should I do?" → one answer


@dataclass(frozen=True)
class CoachContext:
    """Rich context for coaching responses."""

    profile_id: uuid.UUID
    persona: UserPersona = UserPersona.STANDARD
    mode: CoachingMode = CoachingMode.REACTIVE_CHAT
    timezone: str = "UTC"
    now: datetime = field(default_factory=lambda: datetime.now(UTC))
    # Rich data sources
    growth_snapshot: dict[str, Any] | None = None
    workspace_context: str | None = None
    active_focus_session: dict[str, Any] | None = None
    recent_distractions: list[dict[str, Any]] = field(default_factory=list)
    # Preferences
    low_tech_mode: bool = False
    proactive_enabled: bool = True
    morning_briefing_time: str | None = None  # HH:MM


@dataclass(frozen=True)
class CoachResponse:
    """Structured coaching response with citation and action."""

    content: str  # Main response (plain text for low-tech, markdown otherwise)
    mode: CoachingMode
    persona: UserPersona
    # Citations for trust/transparency
    citations: list[dict[str, Any]] = field(default_factory=list)
    # Single actionable next step (always present)
    next_action: dict[str, Any] | None = None
    # Metadata
    generated_at: datetime = field(default_factory=lambda: datetime.now(UTC))
    # For proactive: when to show next
    next_proactive_at: datetime | None = None


class CoachService:
    """Proactive AI coach with persona adaptation."""

    def __init__(
        self,
        *,
        ai_provider: AIProvider,
        store: TableStore,
        growth_service: GrowthService,
        workspace_context: WorkspaceContext,
        settings_service: Any = None,
    ) -> None:
        self._provider = ai_provider
        self._store = store
        self._growth = growth_service
        self._workspace = workspace_context
        self._settings = settings_service

    # =========================================================================
    # Public API — Proactive Briefings
    # =========================================================================

    async def morning_briefing(self, profile_id: uuid.UUID) -> CoachResponse:
        """Generate proactive morning briefing: 3 priorities, 1 focus block."""
        context = await self._build_context(profile_id, CoachingMode.PROACTIVE_BRIEFING)
        return await self._generate_briefing(context, "morning")

    async def weekly_review(self, profile_id: uuid.UUID) -> CoachResponse:
        """Generate weekly review: completed tasks, goal progress, insights."""
        context = await self._build_context(profile_id, CoachingMode.PROACTIVE_BRIEFING)
        return await self._generate_briefing(context, "weekly")

    # =========================================================================
    # Public API — Reactive Coaching (Single Action)
    # =========================================================================

    async def next_step(
        self, profile_id: uuid.UUID, goal_id: uuid.UUID | None = None
    ) -> CoachResponse:
        """Single clear next action for time-poor users."""
        context = await self._build_context(profile_id, CoachingMode.NEXT_STEP)
        if goal_id:
            context = CoachContext(**{**context.__dict__, "goal_focus": goal_id})
        return await self._generate_next_step(context)

    async def breakdown_task(self, profile_id: uuid.UUID, task_title: str) -> CoachResponse:
        """Break a task into 5 micro-steps (ADHD-friendly)."""
        context = await self._build_context(profile_id, CoachingMode.BREAKDOWN)
        context = CoachContext(**{**context.__dict__, "task_to_breakdown": task_title})
        return await self._generate_breakdown(context)

    async def body_double_session(
        self,
        profile_id: uuid.UUID,
        duration_minutes: int = 25,
        task_context: str | None = None,
    ) -> CoachResponse:
        """Start a body doubling session: 'I'll stay here while you work for 25 min'."""
        context = await self._build_context(profile_id, CoachingMode.BODY_DOUBLE)
        context = CoachContext(
            **{
                **context.__dict__,
                "body_double_duration": duration_minutes,
                "body_double_task": task_context,
            }
        )
        return await self._generate_body_double(context)

    async def stuck_nudge(self, profile_id: uuid.UUID) -> CoachResponse | None:
        """Detect if user is stuck (long focus session, no progress) and nudge."""
        context = await self._build_context(profile_id, CoachingMode.STUCK_NUDGE)
        if not await self._is_stuck(context):
            return None
        return await self._generate_stuck_nudge(context)

    async def celebrate_progress(self, profile_id: uuid.UUID) -> CoachResponse | None:
        """Detect milestone (goal 80%+, task streak) and celebrate."""
        context = await self._build_context(profile_id, CoachingMode.CELEBRATION)
        milestone = await self._detect_milestone(context)
        if not milestone:
            return None
        context = CoachContext(**{**context.__dict__, "milestone": milestone})
        return await self._generate_celebration(context)

    async def low_tech_simple(self, profile_id: uuid.UUID, question: str) -> CoachResponse:
        """Low-tech mode: 'What should I do now?' → one plain answer."""
        context = await self._build_context(profile_id, CoachingMode.LOW_TECH_SIMPLE)
        context = CoachContext(**{**context.__dict__, "low_tech_question": question})
        return await self._generate_low_tech_response(context)

    async def get_context_summary(self, profile_id: uuid.UUID) -> dict[str, Any]:
        """Get current context summary for UI: priorities, goals, focus, health."""
        context = await self._build_context(profile_id, CoachingMode.REACTIVE_CHAT)
        return self._summarize_context(context)

    # =========================================================================
    # Context Building
    # =========================================================================

    async def _build_context(
        self,
        profile_id: uuid.UUID,
        mode: CoachingMode,
    ) -> CoachContext:
        """Build rich coaching context from all data sources."""
        # Fetch growth snapshot (goals, tasks, priorities, evidence)
        identities = await self._growth.records.list(profile_id, "growth_identity")
        timezone = identities[0].get("timezone", "UTC") if identities else "UTC"
        now = datetime.now(UTC)
        today = now.date()

        growth_snapshot = await self._growth.snapshot(profile_id, today, timezone)
        workspace_ctx = await self._workspace.build(profile_id, "")
        preferences = PreferenceService(self._store)
        await preferences.privacy(profile_id)

        # Detect persona from behavior patterns
        persona = await self._detect_persona(profile_id, growth_snapshot)

        # Check for active focus session
        focus_sessions = await self._store.list_bounded(
            "focus_sessions",
            filters={"profile_id": profile_id, "status": "in_progress"},
            limit=1,
        )
        active_focus = focus_sessions[0] if focus_sessions else None

        # Check recent distractions (interruptions in current focus session)
        recent_distractions: list[dict[str, Any]] = []
        if active_focus:
            distractions = await self._store.list_bounded(
                "focus_interruptions",
                filters={"focus_session_id": active_focus["id"]},
                limit=10,
            )
            recent_distractions = list(distractions)

        # AI settings
        ai_settings = {}
        if self._settings:
            with contextlib.suppress(Exception):
                ai_settings = await self._settings.get_or_default(profile_id)

        return CoachContext(
            profile_id=profile_id,
            persona=persona,
            mode=mode,
            timezone=timezone,
            now=now,
            growth_snapshot=growth_snapshot,
            workspace_context=workspace_ctx,
            active_focus_session=active_focus,
            recent_distractions=recent_distractions,
            low_tech_mode=persona == UserPersona.LOW_TECH,
            proactive_enabled=ai_settings.get("proactive_enabled", True),
            morning_briefing_time=ai_settings.get("morning_plan_time"),
        )

    async def _detect_persona(
        self,
        profile_id: uuid.UUID,
        snapshot: dict[str, Any],
    ) -> UserPersona:
        """Detect user persona from behavior patterns."""
        # Low-tech signals: never uses AI, low feature adoption, simple language
        ai_turns = await self._growth.records.list(profile_id, "growth_ai_turns")
        if len(ai_turns) < 3:
            return UserPersona.LOW_TECH

        # ADHD signals: many short focus sessions, high interruption count, task switching
        focus_sessions = await self._store.list_bounded(
            "focus_sessions",
            filters={"profile_id": profile_id},
            limit=20,
        )
        if focus_sessions:
            avg_interruptions = sum(s.get("interruption_count", 0) for s in focus_sessions) / len(
                focus_sessions
            )
            avg_duration = sum(s.get("planned_minutes", 0) for s in focus_sessions) / len(
                focus_sessions
            )
            if avg_interruptions > 2 or (avg_duration > 0 and avg_duration < 20):
                return UserPersona.ADHD

        # Time-poor signals: uses AI but brief sessions, asks for summaries/next steps
        if len(ai_turns) > 10:
            # Check if they use summary/brief endpoints
            return UserPersona.TIME_POOR

        # Achievement signals: active goals, tracks progress, completes milestones
        active_goals = [g for g in snapshot.get("goals", []) if g["status"] == "active"]
        if len(active_goals) >= 2:
            return UserPersona.ACHIEVEMENT

        return UserPersona.STANDARD

    # =========================================================================
    # Generation Methods (AI-Powered)
    # =========================================================================

    async def _generate_briefing(self, context: CoachContext, briefing_type: str) -> CoachResponse:
        """Generate morning or weekly briefing using AI."""
        if briefing_type == "morning":
            prompt = self._build_morning_prompt(context)
        else:
            prompt = self._build_weekly_prompt(context)

        request = ChatRequest(
            messages=[ChatMessage(role="system", content=prompt)],
            model=(context.growth_snapshot or {}).get("ai_model", "default"),
            temperature=0.3,
            max_tokens=800,
        )

        response = await self._provider.chat(request)
        return self._parse_coach_response(response, context, CoachingMode.PROACTIVE_BRIEFING)

    async def _generate_next_step(self, context: CoachContext) -> CoachResponse:
        """Generate single next action."""
        prompt = self._build_next_step_prompt(context)
        request = ChatRequest(
            messages=[ChatMessage(role="system", content=prompt)],
            model=(context.growth_snapshot or {}).get("ai_model", "default"),
            temperature=0.2,
            max_tokens=400,
        )
        response = await self._provider.chat(request)
        return self._parse_coach_response(response, context, CoachingMode.NEXT_STEP)

    async def _generate_breakdown(self, context: CoachContext) -> CoachResponse:
        """Generate micro-step breakdown for a task."""
        task_title = context.__dict__.get("task_to_breakdown", "")
        prompt = self._build_breakdown_prompt(context, task_title)
        request = ChatRequest(
            messages=[ChatMessage(role="system", content=prompt)],
            model=(context.growth_snapshot or {}).get("ai_model", "default"),
            temperature=0.3,
            max_tokens=600,
        )
        response = await self._provider.chat(request)
        return self._parse_coach_response(response, context, CoachingMode.BREAKDOWN)

    async def _generate_body_double(self, context: CoachContext) -> CoachResponse:
        """Generate body doubling session starter."""
        duration = context.__dict__.get("body_double_duration", 25)
        task = context.__dict__.get("body_double_task", "")
        prompt = self._build_body_double_prompt(context, duration, task)
        request = ChatRequest(
            messages=[ChatMessage(role="system", content=prompt)],
            model=(context.growth_snapshot or {}).get("ai_model", "default"),
            temperature=0.4,
            max_tokens=500,
        )
        response = await self._provider.chat(request)
        return self._parse_coach_response(response, context, CoachingMode.BODY_DOUBLE)

    async def _generate_stuck_nudge(self, context: CoachContext) -> CoachResponse:
        """Generate supportive nudge for stuck user."""
        prompt = self._build_stuck_nudge_prompt(context)
        request = ChatRequest(
            messages=[ChatMessage(role="system", content=prompt)],
            model=(context.growth_snapshot or {}).get("ai_model", "default"),
            temperature=0.4,
            max_tokens=400,
        )
        response = await self._provider.chat(request)
        return self._parse_coach_response(response, context, CoachingMode.STUCK_NUDGE)

    async def _generate_celebration(self, context: CoachContext) -> CoachResponse:
        """Generate celebration for milestone."""
        milestone = context.__dict__.get("milestone", {})
        prompt = self._build_celebration_prompt(context, milestone)
        request = ChatRequest(
            messages=[ChatMessage(role="system", content=prompt)],
            model=(context.growth_snapshot or {}).get("ai_model", "default"),
            temperature=0.5,
            max_tokens=400,
        )
        response = await self._provider.chat(request)
        return self._parse_coach_response(response, context, CoachingMode.CELEBRATION)

    async def _generate_low_tech_response(self, context: CoachContext) -> CoachResponse:
        """Generate plain-language response for low-tech users."""
        question = context.__dict__.get("low_tech_question", "What should I do now?")
        prompt = self._build_low_tech_prompt(context, question)
        request = ChatRequest(
            messages=[ChatMessage(role="system", content=prompt)],
            model=(context.growth_snapshot or {}).get("ai_model", "default"),
            temperature=0.3,
            max_tokens=300,
        )
        response = await self._provider.chat(request)
        return self._parse_coach_response(response, context, CoachingMode.LOW_TECH_SIMPLE)

    # =========================================================================
    # Prompt Builders (Persona-Adaptive)
    # =========================================================================

    def _build_morning_prompt(self, context: CoachContext) -> str:
        snapshot = context.growth_snapshot or {}
        priorities = snapshot.get("priorities", [])[:3]
        goals = [g for g in snapshot.get("goals", []) if g["status"] == "active"][:3]
        overdue = snapshot.get("overdue", 0)
        warnings = snapshot.get("warnings", [])

        # Persona-specific framing
        if context.persona == UserPersona.LOW_TECH:
            tone = "Speak simply. No jargon. No markdown. One short paragraph per point. End with ONE clear thing to do first."  # noqa: E501
        elif context.persona == UserPersona.ADHD:
            tone = "Be encouraging but direct. Acknowledge friction. Suggest a tiny start (2 min). Offer body doubling. End with ONE micro-step."  # noqa: E501
        elif context.persona == UserPersona.TIME_POOR:
            tone = "Ultra concise. 3 bullets max. No fluff. End with THE single next action."
        elif context.persona == UserPersona.ACHIEVEMENT:
            tone = "Show progress on goals. Connect priorities to goal advancement. End with the highest-leverage next action."  # noqa: E501
        else:
            tone = "Calm, specific, grounded in their data. End with one concrete next step."

        priority_lines = []
        for i, p in enumerate(priorities, 1):
            reason = p.get("reason", "")
            goal_ref = f" → {p['goal_title']}" if p.get("goal_title") else ""
            priority_lines.append(f"{i}. {p['title']} ({reason}{goal_ref})")

        goal_lines = []
        for g in goals:
            progress = g.get("progress_percent", 0)
            goal_lines.append(f"- {g['title']}: {progress}% complete")

        citations = []
        if priorities:
            citations.append(
                {"type": "priorities", "source": "growth_priorities", "count": len(priorities)}
            )
        if goals:
            citations.append({"type": "goals", "source": "active_goals", "count": len(goals)})

        return f"""You are Orovi's morning coach. {tone}

Today is {context.now.date().isoformat()}.

USER'S TOP PRIORITIES (from their weekly plan + goals):
{chr(10).join(priority_lines) if priority_lines else "No priorities set yet."}

ACTIVE GOALS:
{chr(10).join(goal_lines) if goal_lines else "No active goals."}

{f"⚠️ {overdue} overdue task(s)" if overdue else ""}
{chr(10).join(f"⚠️ {w}" for w in warnings) if warnings else ""}

CITATIONS (reference these explicitly in your response):
{json.dumps(citations)}

Generate a morning briefing with:
1. A one-sentence day overview
2. The 3 priorities (or "Set your weekly plan to get priorities")
3. ONE suggested focus block (title + duration)
4. ONE clear next action to start the day

Format for low-tech: plain paragraphs, no markdown, no bullet chars.
Format for others: clean markdown okay.
"""

    def _build_weekly_prompt(self, context: CoachContext) -> str:
        snapshot = context.growth_snapshot or {}
        trends = snapshot.get("trends", [])[-4:]  # Last 4 weeks
        sum(1 for t in trends[-1:] if t.get("actions", 0) > 0)
        goals = [g for g in snapshot.get("goals", []) if g["status"] == "active"]
        evidence = snapshot.get("evidence", [])[:5]

        if context.persona == UserPersona.LOW_TECH:
            tone = "Plain language. No charts. No percentages. Just: what got done, what moved forward, one thing for next week."  # noqa: E501
        elif context.persona == UserPersona.ADHD:
            tone = (
                "Celebrate wins first. Visual progress. Gentle on misses. One focus for next week."
            )
        elif context.persona == UserPersona.TIME_POOR:
            tone = "3 bullets: done, progressed, next. That's it."
        elif context.persona == UserPersona.ACHIEVEMENT:
            tone = "Quantify progress per goal. Show momentum. Identify the blocker. One strategic next step."  # noqa: E501
        else:
            tone = "Balanced reflection. Specifics over generics. One forward-looking action."

        trend_lines = []
        for t in trends:
            trend_lines.append(
                f"Week of {t['week_start']}: {t['actions']} actions, {t['outcomes']} outcomes, {t['evidence']} evidence"  # noqa: E501
            )

        goal_progress = []
        for g in goals:
            goal_progress.append(f"- {g['title']}: {g['progress_percent']}% ({g['area']})")

        citations = [
            {"type": "weekly_trends", "source": "growth_trends", "weeks": len(trends)},
            {"type": "goals", "source": "active_goals", "count": len(goals)},
            {"type": "evidence", "source": "growth_evidence", "count": len(evidence)},
        ]

        return f"""You are Orovi's weekly review coach. {tone}

Week ending {context.now.date().isoformat()}.

WEEKLY TRENDS (last 4 weeks):
{chr(10).join(trend_lines) if trend_lines else "No weekly data yet."}

GOAL PROGRESS:
{chr(10).join(goal_progress) if goal_progress else "No active goals."}

RECENT EVIDENCE (wins/learnings):
{
            chr(10).join(f"- {e.get('note', '')[:120]}" for e in evidence)
            if evidence
            else "No evidence recorded."
        }

CITATIONS:
{json.dumps(citations)}

Generate a weekly review with:
1. One-sentence summary of the week
2. Top 2-3 wins (specific, cited)
3. Goal progress highlights (cite % changes)
4. One blocker or pattern noticed
5. ONE focus for next week (specific, actionable)
"""

    def _build_next_step_prompt(self, context: CoachContext) -> str:
        snapshot = context.growth_snapshot or {}
        priorities = snapshot.get("priorities", [])
        goal_focus = context.__dict__.get("goal_focus")

        if context.persona == UserPersona.LOW_TECH:
            tone = "One sentence. Plain words. No markdown. Just the next thing to do."
        elif context.persona == UserPersona.ADHD:
            tone = "Tiny step (2-5 min). Specific. Low friction. 'Open the doc and write one sentence' level."  # noqa: E501
        elif context.persona == UserPersona.TIME_POOR:
            tone = "One line. The single highest-leverage action right now."
        elif context.persona == UserPersona.ACHIEVEMENT:
            tone = "Which action advances your top goal most? Be specific with goal reference."
        else:
            tone = "One clear, grounded next action with brief why."

        if goal_focus:
            goal = next(
                (g for g in snapshot.get("goals", []) if str(g["id"]) == str(goal_focus)), None
            )
            focus_text = f"User asked about goal: {goal['title'] if goal else 'unknown'}"
        else:
            focus_text = f"Top priority: {priorities[0]['title'] if priorities else 'none set'}"

        citations = [
            {
                "type": "next_step",
                "source": "growth_priorities",
                "priority": priorities[0] if priorities else None,
            }
        ]

        return f"""You are Orovi's next-step coach. {tone}

{focus_text}

ALL PRIORITIES:
{
            chr(10).join(f"- {p['title']}: {p['reason']}" for p in priorities[:5])
            if priorities
            else "No priorities. User needs to set a weekly plan."
        }

CITATIONS:
{json.dumps(citations)}

Return ONE next action as JSON:
{{
  "action": "specific verb phrase (e.g., 'Open the project brief and write the first paragraph')",
  "why": "one sentence linking to priority/goal",
  "estimated_minutes": 15,
  "task_type": "deep_work|admin|creative|learning|health"
}}
"""

    def _build_breakdown_prompt(self, context: CoachContext, task_title: str) -> str:
        if context.persona == UserPersona.LOW_TECH:
            tone = "5 tiny steps. Plain words. No jargon. Each step doable in 5-15 min."
        elif context.persona == UserPersona.ADHD:
            tone = "5 MICRO steps. Each ≤15 min. First step = 'open file' or 'write one line' level. No decision points. Numbered list."  # noqa: E501
        else:
            tone = "5 concrete sub-tasks. Each independently actionable. Logical sequence."

        return f"""You are Orovi's task breakdown coach. {tone}

Task to break down: "{task_title}"

User context: {
            (context.growth_snapshot or {}).get("recommendation", "No context")
            if context.growth_snapshot
            else "No context"
        }

Return JSON array of 5 steps:
[
  {{"step": 1, "title": "tiny specific action", "minutes": 10, "type": "start"}},
  {{"step": 2, "title": "next concrete action", "minutes": 15, "type": "continue"}},
  ...
]
Types: start, continue, polish, review, wrap
"""

    def _build_body_double_prompt(self, context: CoachContext, duration: int, task: str) -> str:
        if context.persona == UserPersona.LOW_TECH:
            tone = "Warm, simple. 'I'm here with you for 25 minutes. Let's start with [tiny step].'"
        elif context.persona == UserPersona.ADHD:
            tone = "Enthusiastic body double. 'I'll stay right here. Your only job: [micro-step]. No phone. No tabs. Just this.'"  # noqa: E501
        elif context.persona == UserPersona.TIME_POOR:
            tone = f"Efficient. '{duration} min focus. Task: {task or 'your top priority'}. Starting now.'"  # noqa: E501
        else:
            tone = f"Calm presence. '{duration} minutes together. Task: {task or 'your priority'}. We begin with one small step.'"  # noqa: E501

        default_task = task or "your priority from growth plan"
        return f"""You are Orovi's body double companion. {tone}

Session: {duration} minutes
Task context: {default_task}

User's current priorities: {
            (context.growth_snapshot or {}).get("priorities", [{}])[0].get("title", "none")
            if context.growth_snapshot
            else "unknown"
        }

Generate a session starter message that:
1. Acknowledges the commitment
2. Names the first micro-step (≤5 min)
3. Sets the boundary (no phone, no other tabs)
4. Offers a check-in at halfway

Keep it warm but focused. One paragraph.
"""

    def _build_stuck_nudge_prompt(self, context: CoachContext) -> str:
        focus = context.active_focus_session
        duration = 0
        if focus and focus.get("started_at"):
            started = datetime.fromisoformat(str(focus["started_at"]).replace("Z", "+00:00"))
            duration = int((context.now - started).total_seconds() / 60)

        interruptions = len(context.recent_distractions)
        distraction_sources = [d.get("source", "unknown") for d in context.recent_distractions[:3]]

        if context.persona == UserPersona.LOW_TECH:
            tone = "Gentle. 'Stuck? Let's make it smaller.' One option."
        elif context.persona == UserPersona.ADHD:
            tone = "Non-judgmental. Name the distraction pattern. Offer: break down, switch, or body double. One clear path."  # noqa: E501
        elif context.persona == UserPersona.TIME_POOR:
            tone = f"Direct. '{duration} min in. Stuck? Options: break it down (2 min), switch task, or end session. Pick one.'"  # noqa: E501
        else:
            tone = "Empathetic. Normalize stuckness. Offer 3 concrete paths. Let them choose."

        return f"""You are Orovi's stuck-detection coach. {tone}

User has been in a focus session for {duration} minutes.
Interruptions: {interruptions} (sources: {
            ", ".join(distraction_sources) if distraction_sources else "none"
        })
Current task: {focus.get("task_title", "unknown") if focus else "unknown"}

Priorities: {
            (context.growth_snapshot or {}).get("priorities", [{}])[0].get("title", "none")
            if context.growth_snapshot
            else "unknown"
        }

Generate a supportive nudge (2-3 sentences max) offering ONE of:
- Break the task into a 5-min micro-step
- Switch to a different priority
- Take a 5-min break and return
- End the session intentionally

End with: "Want me to [specific offer]?"
"""

    def _build_celebration_prompt(self, context: CoachContext, milestone: dict[str, Any]) -> str:
        mtype = milestone.get("type", "progress")
        title = milestone.get("title", "a goal")
        progress = milestone.get("progress", 0)

        if context.persona == UserPersona.LOW_TECH:
            tone = 'Simple celebration. "Great job on [thing]! You\'re [progress]% there. Next: [one step]."'  # noqa: E501
        elif context.persona == UserPersona.ADHD:
            tone = 'Dopamine hit! "🎉 [Title] is [progress]% done! That\'s huge. Want to ride the momentum with a 15-min push on the next piece?"'  # noqa: E501
        elif context.persona == UserPersona.ACHIEVEMENT:
            tone = "Progress quantified. \"Goal '[title]' reached [progress]%. [Specifics on what moved]. The gap to 100%: [remaining]. Next high-leverage action: [action].\""  # noqa: E501
        else:
            tone = "Warm acknowledgment. Specific progress. One forward step."

        return f"""You are Orovi's celebration coach. {tone}

Milestone: {mtype}
Title: {title}
Progress: {progress}%

Context: {
            (context.growth_snapshot or {}).get("recommendation", "")
            if context.growth_snapshot
            else ""
        }

Generate a celebration message (2-3 sentences) that:
1. Names the specific achievement
2. Quantifies progress
3. Ends with ONE optional next action (framed as 'want to...')
"""

    def _build_low_tech_prompt(self, context: CoachContext, question: str) -> str:
        snapshot = context.growth_snapshot or {}
        priorities = snapshot.get("priorities", [])[:3]

        return f"""You are Orovi's simple helper. The user finds technology overwhelming.

RULES:
- PLAIN TEXT ONLY. No markdown, no bold, no bullet points, no formatting.
- Short sentences. Simple words. One idea per sentence.
- Maximum 3 sentences total.
- End with ONE clear action the user can do right now.
- Never say "I suggest" or "You should". Say "Do this:" or "Next:"

User asked: "{question}"

Their top priorities:
{
            chr(10).join(f"- {p['title']}" for p in priorities)
            if priorities
            else "None set. They need a weekly plan first."
        }

Answer in plain text. Example:
"You have three priorities today. The first is finish the project brief. Next: Open the brief
and write the first paragraph."
"""

    # =========================================================================
    # Helpers
    # =========================================================================

    async def _is_stuck(self, context: CoachContext) -> bool:
        """Detect if user is stuck in a focus session."""
        focus = context.active_focus_session
        if not focus:
            return False

        started_at = focus.get("started_at")
        if not started_at:
            return False

        started = datetime.fromisoformat(str(started_at).replace("Z", "+00:00"))
        duration_min = (context.now - started).total_seconds() / 60

        # Stuck if: >30 min with high interruptions, or >60 min regardless
        interruptions = len(context.recent_distractions)
        return (duration_min > 30 and interruptions >= 2) or duration_min > 60

    async def _detect_milestone(self, context: CoachContext) -> dict[str, Any] | None:
        """Detect celebration-worthy milestones."""
        snapshot = context.growth_snapshot or {}
        goals = [g for g in snapshot.get("goals", []) if g["status"] == "active"]

        for goal in goals:
            progress = goal.get("progress_percent", 0)
            if progress >= 80 and progress < 100:
                # Check if we haven't celebrated this milestone recently
                celebrations = await self._store.list_bounded(
                    "ai_celebrations",
                    filters={"profile_id": context.profile_id, "goal_id": goal["id"]},
                    limit=1,
                )
                last_celebrated = (
                    celebrations[0].get("progress_at_celebration", 0) if celebrations else 0
                )
                if progress >= last_celebrated + 20:  # Celebrate every 20%
                    return {
                        "type": "goal_progress",
                        "goal_id": goal["id"],
                        "title": goal["title"],
                        "progress": progress,
                    }

        # Task streak milestone
        tasks = snapshot.get("tasks", [])
        completed_recent = [
            t for t in tasks if t["status"] == "completed" and t.get("completed_at")
        ]
        if len(completed_recent) >= 5:
            # Check 5-day streak
            dates = set()
            for t in completed_recent:
                dt = datetime.fromisoformat(str(t["completed_at"]).replace("Z", "+00:00"))
                dates.add(dt.date())
            streak = 0
            check_date = context.now.date()
            while check_date in dates:
                streak += 1
                check_date -= timedelta(days=1)
            if streak >= 5:
                return {
                    "type": "task_streak",
                    "title": f"{streak}-day completion streak",
                    "progress": streak * 10,  # Arbitrary
                }

        return None

    def _parse_coach_response(
        self,
        response: ChatResponse,
        context: CoachContext,
        mode: CoachingMode,
    ) -> CoachResponse:
        """Parse AI response into structured CoachResponse."""
        content = response.message.content.strip()

        # Try to extract structured next_action from JSON in response
        next_action = None
        citations = []

        # Look for JSON block with next_action
        import re

        json_match = re.search(r"\{.*\"action\".*\}", content, re.DOTALL)
        if json_match:
            try:
                parsed = json.loads(json_match.group(0))
                next_action = {
                    "action": parsed.get("action", ""),
                    "why": parsed.get("why", ""),
                    "estimated_minutes": parsed.get("estimated_minutes", 15),
                    "task_type": parsed.get("task_type", "deep_work"),
                }
                # Remove JSON from content
                content = content.replace(json_match.group(0), "").strip()
            except json.JSONDecodeError:
                pass

        # Extract citations from content patterns like [source: type]
        cite_matches = re.findall(r"\[source:\s*(\w+),\s*type:\s*(\w+)\]", content)
        for source, ctype in cite_matches:
            citations.append({"source": source, "type": ctype})
        # Clean citation markers from content
        content = re.sub(r"\[source:[^\]]+\]", "", content).strip()

        # Fallback next_action from context
        if not next_action and context.growth_snapshot:
            priorities = (context.growth_snapshot or {}).get("priorities", [])
            if priorities:
                next_action = {
                    "action": f"Start: {priorities[0]['title']}",
                    "why": priorities[0].get("reason", "Top priority from your plan"),
                    "estimated_minutes": priorities[0].get("estimated_minutes", 30),
                    "task_type": "deep_work",
                }

        # For low-tech, ensure plain text
        if context.low_tech_mode:
            content = self._strip_markdown(content)

        return CoachResponse(
            content=content,
            mode=mode,
            persona=context.persona,
            citations=citations,
            next_action=next_action,
        )

    def _strip_markdown(self, text: str) -> str:
        """Strip markdown formatting for low-tech mode."""
        import re

        # Remove markdown symbols
        text = re.sub(r"\*\*(.*?)\*\*", r"\1", text)  # bold
        text = re.sub(r"\*(.*?)\*", r"\1", text)  # italic
        text = re.sub(r"`(.*?)`", r"\1", text)  # code
        text = re.sub(r"^#+\s*", "", text, flags=re.MULTILINE)  # headers
        text = re.sub(r"^\s*[-*]\s*", "", text, flags=re.MULTILINE)  # bullets
        text = re.sub(r"^\s*\d+\.\s*", "", text, flags=re.MULTILINE)  # numbered
        text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)  # links
        return text.strip()

    def _summarize_context(self, context: CoachContext) -> dict[str, Any]:
        """Summarize context for UI consumption."""
        snapshot = context.growth_snapshot or {}
        priorities = snapshot.get("priorities", [])[:3]
        goals = [g for g in snapshot.get("goals", []) if g["status"] == "active"][:5]

        return {
            "persona": context.persona.value,
            "priorities": [
                {
                    "title": p["title"],
                    "reason": p["reason"],
                    "estimated_minutes": p.get("estimated_minutes"),
                    "goal_title": p.get("goal_title"),
                }
                for p in priorities
            ],
            "goals": [
                {
                    "id": g["id"],
                    "title": g["title"],
                    "area": g["area"],
                    "progress_percent": g.get("progress_percent", 0),
                    "importance": g.get("importance", 3),
                }
                for g in goals
            ],
            "overdue_count": snapshot.get("overdue", 0),
            "warnings": snapshot.get("warnings", []),
            "active_focus": {
                "task_title": context.active_focus_session.get("task_title")
                if context.active_focus_session
                else None,
                "planned_minutes": context.active_focus_session.get("planned_minutes")
                if context.active_focus_session
                else None,
                "elapsed_minutes": int(
                    (
                        context.now
                        - datetime.fromisoformat(
                            str(context.active_focus_session["started_at"]).replace("Z", "+00:00")
                        )
                    ).total_seconds()
                    / 60
                )
                if context.active_focus_session and context.active_focus_session.get("started_at")
                else 0,
            }
            if context.active_focus_session
            else None,
            "recent_distractions_count": len(context.recent_distractions),
            "proactive_enabled": context.proactive_enabled,
        }
