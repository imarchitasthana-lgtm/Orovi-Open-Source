"""Pydantic DTOs for AI routes.

The streaming NDJSON transport (ADR-012) carves a shape around
:class:`ChatStreamChunkOut` so clients can decode one frame at a
time — the ``done`` flag is the only switch between incremental
chunks and the terminal ``response`` payload.
"""

from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Any, Literal

from pydantic import BaseModel, Field

RoleLiteral = Literal["user", "assistant", "system"]
PeriodLiteral = Literal["daily", "weekly", "monthly"]


# ---------------------------------------------------------------------
# Chat
# ---------------------------------------------------------------------


class ChatRequestIn(BaseModel):
    """POST body for ``/api/v1/ai/chat``.

    ``stream`` toggles between NDJSON streaming transport (default)
    and a single non-streaming JSON response. ``conversation_id`` is
    optional; a fresh conversation is created when absent.
    """

    user_message: str = Field(..., min_length=1, max_length=8192)
    conversation_id: uuid.UUID | None = None
    stream: bool = True


class ChatMessageOut(BaseModel):
    """A single message in a chat history response."""

    id: uuid.UUID
    conversation_id: uuid.UUID
    role: RoleLiteral
    content: str
    model: str | None = None
    prompt_tokens: int | None = None
    completion_tokens: int | None = None
    token_count: int | None = None
    created_at: datetime | None = None


class ChatResponseOut(BaseModel):
    """Non-streaming chat response (when ``stream=False``).

    Mirrors :class:`ChatResponse` plus the conversation_id so the
    client can continue the conversation on a follow-up turn.
    """

    conversation_id: uuid.UUID
    model: str
    message: ChatMessageOut
    prompt_eval_count: int | None = None
    eval_count: int | None = None
    total_duration_ns: int | None = None


class ChatStreamChunkOut(BaseModel):
    """One NDJSON frame on the streaming chat response.

    Either ``delta`` is non-null (incremental text) and ``done`` is
    False, OR ``done`` is True with either a ``response`` payload or
    an ``error`` string. Clients branch on `done` first, then on
    ``response is not None`` vs ``error is not None``.
    """

    done: bool = False
    delta: str | None = None
    response: ChatResponseOut | None = None
    error: str | None = None


# ---------------------------------------------------------------------
# Conversations
# ---------------------------------------------------------------------


class ConversationOut(BaseModel):
    """Single-conversation summary returned by ``GET /api/v1/ai/conversations``."""

    id: uuid.UUID
    profile_id: uuid.UUID
    title: str | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None


class ConversationHistoryOut(BaseModel):
    """Conversation + its message list."""

    conversation: ConversationOut
    messages: list[ChatMessageOut]


# ---------------------------------------------------------------------
# Memory
# ---------------------------------------------------------------------


class MemoryEntryOut(BaseModel):
    """A single long-term memory row."""

    id: uuid.UUID
    profile_id: uuid.UUID
    category: str
    key: str
    value: dict[str, Any] = Field(default_factory=dict)
    importance: int = Field(ge=1, le=10)
    is_archived: bool = False
    last_accessed_at: datetime | None = None
    created_at: datetime | None = None


class MemoryCreateIn(BaseModel):
    """POST body for ``/api/v1/ai/memory``."""

    category: str = Field(..., min_length=1, max_length=20)
    key: str = Field(..., min_length=1, max_length=200)
    value: dict[str, Any] | str | int | float | list[Any]
    importance: int = Field(default=5, ge=1, le=10)


# ---------------------------------------------------------------------
# Summaries
# ---------------------------------------------------------------------


class SummaryOut(BaseModel):
    """A cached summary row."""

    id: uuid.UUID
    profile_id: uuid.UUID
    period_type: PeriodLiteral
    period_start: date
    period_end: date
    content: str
    ai_model: str
    source_message_count: int
    created_at: datetime | None = None


class SummaryGenerateIn(BaseModel):
    """POST body for ``/api/v1/ai/summary/generate``."""

    period_type: PeriodLiteral
    period_start: date
    period_end: date | None = None
    model: str | None = None


# ---------------------------------------------------------------------
# Health / Models
# ---------------------------------------------------------------------


class AIHealthOut(BaseModel):
    """Health snapshot from ``GET /api/v1/ai/health``."""

    reachable: bool
    active_model: str | None
    models_available: list[str]
    last_checked_at: datetime
    error: str | None = None


class ModelInfoOut(BaseModel):
    """Single model from ``GET /api/v1/ai/models``."""

    name: str
    size_bytes: int | None = None
    family: str | None = None


class AISettingsUpdateIn(BaseModel):
    """PATCH body for ``/api/v1/ai/settings``.

    All fields optional — only the fields provided are updated. The
    per-profile ``ai_settings`` row is created on first edit; until
    then the service returns global ``Settings`` defaults.
    """

    active_model: str | None = Field(default=None, min_length=1, max_length=200)
    fallback_models: list[str] | None = None
    temperature: float | None = Field(default=None, ge=0.0, le=2.0)
    max_tokens: int | None = Field(default=None, ge=64, le=32768)
    proactive_enabled: bool | None = None


class AISettingsOut(BaseModel):
    """Settings snapshot returned by ``GET/PATCH /api/v1/ai/settings``.

    ``morning_plan_time`` is a ``time``-shaped value serialised as a
    string (``"HH:MM:SS"``) so clients never have to guess the type.
    """

    profile_id: uuid.UUID
    active_model: str
    fallback_models: list[str]
    temperature: float
    max_tokens: int
    proactive_enabled: bool
    morning_plan_time: str | None = None
    # Cloud mode is opt-in at deployment level. These fields let the
    # client disable cloud choices instead of presenting a dead control.
    cloud_ai_enabled: bool = False
    cloud_ai_default_model: str | None = None


# ---------------------------------------------------------------------
# AI Coach — Proactive & Persona-Aware
# ---------------------------------------------------------------------

# Type aliases for coach modes and personas
CoachModeLiteral = Literal[
    "proactive_briefing",
    "reactive_chat",
    "next_step",
    "breakdown",
    "body_double",
    "stuck_nudge",
    "celebration",
    "low_tech_simple",
]

CoachPersonaLiteral = Literal["low_tech", "adhd", "time_poor", "achievement", "standard"]


class CoachCitationOut(BaseModel):
    """Citation for a coaching response."""

    source: str
    type: str
    count: int | None = None
    priority: dict[str, Any] | None = None


class CoachNextActionOut(BaseModel):
    """Single actionable next step."""

    action: str
    why: str
    estimated_minutes: int
    task_type: str


class CoachResponseOut(BaseModel):
    """Structured coaching response."""

    content: str
    mode: str
    persona: str
    citations: list[CoachCitationOut] = Field(default_factory=list)
    next_action: CoachNextActionOut | None = None
    generated_at: datetime
    next_proactive_at: datetime | None = None


# --- Briefing Endpoints ---


class MorningBriefingOut(CoachResponseOut):
    """Morning briefing response."""

    pass


class WeeklyReviewOut(CoachResponseOut):
    """Weekly review response."""

    pass


# --- Next Step ---


class NextStepIn(BaseModel):
    """Input for next-step coaching."""

    goal_id: uuid.UUID | None = None


class NextStepOut(CoachResponseOut):
    """Single next action response."""

    pass


# --- Task Breakdown ---


class BreakdownIn(BaseModel):
    """Input for task breakdown."""

    task_title: str = Field(..., min_length=1, max_length=200)


class BreakdownStepOut(BaseModel):
    """Single micro-step in a breakdown."""

    step: int
    title: str
    minutes: int
    type: str


class BreakdownOut(BaseModel):
    """Task breakdown response."""

    steps: list[BreakdownStepOut]
    original_task: str


# --- Body Double ---


class BodyDoubleIn(BaseModel):
    """Input for body doubling session."""

    duration_minutes: int = Field(default=25, ge=5, le=120)
    task_context: str | None = None


class BodyDoubleOut(CoachResponseOut):
    """Body doubling session starter."""

    duration_minutes: int
    task_context: str | None = None
    check_in_at_minute: int


# --- Stuck Nudge ---


class StuckNudgeOut(BaseModel):
    """Stuck detection nudge (null if not stuck)."""

    stuck: bool = False
    response: CoachResponseOut | None = None


# --- Celebration ---


class CelebrationOut(BaseModel):
    """Progress celebration (null if no milestone)."""

    milestone: bool = False
    response: CoachResponseOut | None = None


# --- Low-Tech Simple ---


class LowTechIn(BaseModel):
    """Input for low-tech simple question."""

    question: str = Field(default="What should I do now?", min_length=1, max_length=500)


class LowTechOut(CoachResponseOut):
    """Plain-language response for low-tech users."""

    pass


# --- Context Summary ---


class ContextSummaryOut(BaseModel):
    """Current context summary for UI."""

    persona: str
    priorities: list[dict[str, Any]]
    goals: list[dict[str, Any]]
    overdue_count: int
    warnings: list[str]
    active_focus: dict[str, Any] | None
    recent_distractions_count: int
    proactive_enabled: bool
