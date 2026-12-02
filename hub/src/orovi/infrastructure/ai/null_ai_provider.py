"""``NullAIProvider`` — structural AIProvider no-op.

Used when ``Settings.ai_disabled`` is true or for tests that need
a deterministic offline AI surface. All read methods return empty
shapes; :meth:`chat` and :meth:`stream_chat` raise
:class:`AIUnavailableError` so callers fail loudly rather than
silently producing a fake response.
"""

from __future__ import annotations

from collections.abc import AsyncIterator
from dataclasses import dataclass
from datetime import UTC, datetime

from orovi.infrastructure.ai.ai_types import (
    AIHealthStatus,
    AIUnavailableError,
    ChatRequest,
    ChatResponse,
    ChatStreamChunk,
    ModelInfo,
)


@dataclass
class NullAIProvider:
    """Structural AIProvider no-op; raises on chat, returns empty
    shape on every read method.

    Tests inject this when ``AI_DISABLED=true`` or to assert that
    a dependency that should NOT be called fails loudly.
    """

    fail_message: str = "AI provider disabled"

    async def chat(self, request: ChatRequest) -> ChatResponse:
        raise AIUnavailableError(self.fail_message)

    async def stream_chat(self, request: ChatRequest) -> AsyncIterator[ChatStreamChunk]:
        """Streaming shape: emit a single error chunk and close.

        Mirrors the real provider's contract (one or more chunks,
        final ``done=True``), but with no work to do the only
        meaningful payload is the error code.
        """

        yield ChatStreamChunk(done=True, error=self.fail_message)

    async def list_models(self) -> list[ModelInfo]:
        return []

    async def health(self) -> AIHealthStatus:
        return AIHealthStatus(
            reachable=False,
            active_model=None,
            models_available=[],
            last_checked_at=datetime.now(UTC),
            error=self.fail_message,
        )
