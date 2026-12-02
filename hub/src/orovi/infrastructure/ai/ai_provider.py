"""AI Provider Protocol — the boundary enforced by ``mypy strict``.

ADR-010: there are exactly four surface methods a concrete AI
provider must implement. They are intentionally narrow so the
application layer (chat, daily-plan generation, summary prompts)
is portable across implementations; today only ``OpenAICompatibleProvider``
and ``FakeAIProvider`` satisfy the protocol. Tomorrow a future
provider (e.g. a hosted Anthropic backend for failover) drops in
without touching the application services.
"""

from __future__ import annotations

from collections.abc import AsyncIterator
from typing import Protocol, runtime_checkable

from orovi.infrastructure.ai.ai_types import (
    AIHealthStatus,
    ChatRequest,
    ChatResponse,
    ChatStreamChunk,
    ModelInfo,
)


@runtime_checkable
class AIProvider(Protocol):
    """Narrow surface that every AI provider implementation satisfies.

    Implementations must:

    * Translate ``ChatRequest`` / ``ChatStreamChunk`` to/from the
      provider's native wire format.
    * Stamp ``prompt_eval_count`` / ``eval_count`` /
      ``total_duration_ns`` when the provider reports them.
    * Raise :class:`AIUnavailableError` /
      :class:`AITimeoutError` / :class:`AIInvalidResponseError`
      instead of leaking the HTTP / library types.
    * Apply retry + timeout policies locally so callers can rely
      on the Protocol as the only error contract.
    """

    async def chat(self, request: ChatRequest) -> ChatResponse: ...

    def stream_chat(self, request: ChatRequest) -> AsyncIterator[ChatStreamChunk]: ...

    async def list_models(self) -> list[ModelInfo]: ...

    async def health(self) -> AIHealthStatus: ...
