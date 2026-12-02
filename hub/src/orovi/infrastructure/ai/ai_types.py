"""AI Provider typed surface — DTOs and errors.

The data shapes exchanged between application code and any
concrete :class:`AIProvider` implementation live here. ``AIProvider``
itself is declared in ``ai_provider.py``; the DTOs are kept apart
so a future provider can swap the implementation without touching
the dataclasses below.

Every payload is plain (no methods) so Pydantic ``model_dump`` will
materialise it to a dict for JSON serialisation; streaming chunks
get a ``model_dump_json()`` line per NDJSON frame.
"""

from __future__ import annotations

import uuid
from dataclasses import dataclass
from datetime import datetime

# ---------------------------------------------------------------------
# Errors
# ---------------------------------------------------------------------


class AIError(Exception):
    """Base class for all AI layer errors."""


class AIUnavailableError(AIError):
    """The provider is unreachable (network, DNS, status 5xx)."""


class AITimeoutError(AIError):
    """The provider did not respond inside the configured budget."""


class AIInvalidResponseError(AIError):
    """The provider returned a payload that did not match the contract."""


class AIConfigError(AIError):
    """The provider was asked to operate without required configuration."""


# ---------------------------------------------------------------------
# Request
# ---------------------------------------------------------------------


@dataclass(frozen=True)
class ChatMessage:
    """A single chat message in the conversation context.

    ``role`` follows the OpenAI / cloud AI convention:
    ``"system" | "user" | "assistant"``.
    """

    role: str
    content: str


@dataclass(frozen=True)
class ChatRequest:
    """A non-streaming chat request.

    ``messages`` carries the fully assembled conversation context
    (system + memory summary + history + current user message);
    the application layer is responsible for budget enforcement
    before the request reaches the provider.
    """

    messages: list[ChatMessage]
    model: str
    temperature: float = 0.7
    max_tokens: int = 1024


# ---------------------------------------------------------------------
# Response
# ---------------------------------------------------------------------


@dataclass(frozen=True)
class ChatResponse:
    """Provider response to a non-streaming chat request.

    Token accounting fields are populated by the provider when
    available; ``None`` is permissible for providers that don't
    surface them.
    """

    model: str
    message: ChatMessage
    prompt_eval_count: int | None = None
    eval_count: int | None = None
    total_duration_ns: int | None = None


# ---------------------------------------------------------------------
# Streaming
# ---------------------------------------------------------------------


@dataclass(frozen=True)
class ChatStreamChunk:
    """One chunk in an NDJSON streaming response.

    Format:
    * Incremental chunks: ``done=False``, ``delta`` carries the new
      text fragment returned by the provider since the previous
      chunk.
    * Final chunk: ``done=True``, ``response`` carries the full
      ``ChatResponse`` so the client can persist ``AIMessage``
      from the same shape it just rendered.
    * Error chunk: ``done=True``, ``error`` carries a stable error
      code string (``ai_unavailable`` / ``ai_timeout`` /
      ``ai_invalid_response``).
    """

    done: bool = False
    delta: str | None = None
    response: ChatResponse | None = None
    error: str | None = None
    # Populated on the final chunk by the application layer so the
    # client can navigate to the real conversation after streaming
    # completes (the provider has no knowledge of conversation ids).
    conversation_id: uuid.UUID | None = None


# ---------------------------------------------------------------------
# Health, Models
# ---------------------------------------------------------------------


@dataclass(frozen=True)
class AIHealthStatus:
    """Snapshot of the AI provider's health."""

    reachable: bool
    active_model: str | None
    models_available: list[str]
    last_checked_at: datetime
    error: str | None = None


@dataclass(frozen=True)
class ModelInfo:
    """Static metadata about a model the provider can serve."""

    name: str
    size_bytes: int | None = None
    family: str | None = None


# ---------------------------------------------------------------------
# Provider protocol surface (semantic typing aid)
# ---------------------------------------------------------------------


# Used in container / service to make the public Contract names easy
# to grep for; the structural typing itself lives on ``AIProvider``
# in :mod:`orovi.infrastructure.ai.ai_provider`.
__all__ = [
    "AIConfigError",
    "AIError",
    "AIHealthStatus",
    "AIInvalidResponseError",
    "AITimeoutError",
    "AIUnavailableError",
    "ChatMessage",
    "ChatRequest",
    "ChatResponse",
    "ChatStreamChunk",
    "ModelInfo",
]
