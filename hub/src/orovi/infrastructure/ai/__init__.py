"""AI infrastructure module.

Public surface (per ADR-010):

* :class:`AIProvider` Protocol — the boundary any provider impl
  must satisfy.
* :class:`OpenAICompatibleProvider` — cloud chat and streaming adapter.
* :class:`FakeAIProvider` — the in-memory double for tests.
* :class:`NullAIProvider` — structural no-op for offline / disabled
  deployments.
* :class:`AIHealthCache` — TTL-bounded health snapshot.
* DTOs (``:mod:`orovi.infrastructure.ai.ai_types```) —
  ChatRequest / ChatResponse / ChatStreamChunk / ModelInfo /
  AIHealthStatus; error hierarchy (``AIUnavailableError``,
  ``AITimeoutError``, ``AIInvalidResponseError``, ``AIConfigError``).
"""

from __future__ import annotations

from orovi.infrastructure.ai.ai_provider import AIProvider
from orovi.infrastructure.ai.ai_types import (
    AIConfigError,
    AIError,
    AIHealthStatus,
    AIInvalidResponseError,
    AITimeoutError,
    AIUnavailableError,
    ChatMessage,
    ChatRequest,
    ChatResponse,
    ChatStreamChunk,
    ModelInfo,
)
from orovi.infrastructure.ai.cloud_provider import OpenAICompatibleProvider
from orovi.infrastructure.ai.fake_ai_provider import FakeAIProvider
from orovi.infrastructure.ai.health_cache import AIHealthCache
from orovi.infrastructure.ai.null_ai_provider import NullAIProvider

__all__ = [
    "AIConfigError",
    "AIError",
    "AIHealthStatus",
    "AIHealthStatus",
    "AIInvalidResponseError",
    "AIProvider",
    "AITimeoutError",
    "AIUnavailableError",
    "AIHealthCache",
    "ChatMessage",
    "ChatRequest",
    "ChatResponse",
    "ChatStreamChunk",
    "FakeAIProvider",
    "ModelInfo",
    "NullAIProvider",
    "OpenAICompatibleProvider",
]
