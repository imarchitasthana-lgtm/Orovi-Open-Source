"""``FakeAIProvider`` — in-memory test double.

Bypasses ``httpx`` entirely; programs the canned response and
captures the request payload for assertions. Used by every unit
and integration test that exercises an AI service without cloud AI.
"""

from __future__ import annotations

from collections.abc import AsyncIterator
from dataclasses import dataclass, field
from datetime import UTC, datetime
from typing import Any

from orovi.infrastructure.ai.ai_types import (
    AIHealthStatus,
    ChatMessage,
    ChatRequest,
    ChatResponse,
    ChatStreamChunk,
    ModelInfo,
)


@dataclass
class FakeAIProvider:
    """Programmable AI provider for tests.

    Behavior:
    * ``chat`` returns ``self.canned_response`` (or a sensible default
      echo of the last user message if no canned response is set).
    * ``stream_chat`` returns a single final chunk carrying the
      ``canned_response``; ``deltas`` are split on whitespace for
      token-group simulation if ``streamed_deltas`` is set.
    * ``list_models`` returns ``self.canned_models`` (defaults to one
      llama3 model if unset).
    * ``health`` returns the cached ``canned_health`` payload.

    Tests inspect ``self.calls`` to assert on the bound
    ``ChatRequest`` payloads sent.
    """

    canned_response: ChatResponse | None = None
    canned_models: list[ModelInfo] = field(
        default_factory=lambda: [ModelInfo(name="cloud:test-model", family="cloud")]
    )
    canned_health: AIHealthStatus | None = None
    canned_streamed_deltas: list[str] | None = None
    #: Optional callable raised from chat/stream_chat to simulate
    #: provider errors. Signature ``(request) -> Exception | None``.
    raise_on: Any = None
    calls: list[ChatRequest] = field(default_factory=list)
    # Track async-iteration calls separately so consumers can reason
    # about streaming tests without scanning chat calls.
    stream_calls: list[ChatRequest] = field(default_factory=list)

    async def chat(self, request: ChatRequest) -> ChatResponse:
        self.calls.append(request)
        if self.raise_on is not None:
            exc = self.raise_on(request)
            if exc is not None:
                raise exc
        if self.canned_response is not None:
            return self.canned_response
        # Default behavior: echo the last user message as if from
        # the assistant. Enables "did the request include this?"
        # assertions without ceremony.
        last_user = next(
            (m for m in reversed(request.messages) if m.role == "user"),
            None,
        )
        content = f"AI echo: {last_user.content}" if last_user else "AI echo: <empty>"
        return ChatResponse(
            model=request.model,
            message=ChatMessage(role="assistant", content=content),
            prompt_eval_count=12,
            eval_count=len(content.split()),
            total_duration_ns=1_000_000,
        )

    async def stream_chat(self, request: ChatRequest) -> AsyncIterator[ChatStreamChunk]:
        self.stream_calls.append(request)
        if self.raise_on is not None:
            exc = self.raise_on(request)
            if exc is not None:
                raise exc
        if self.canned_streamed_deltas:
            for delta in self.canned_streamed_deltas:
                yield ChatStreamChunk(done=False, delta=delta)
        elif self.canned_response is not None:
            # Stream the canned response content as a single delta.
            yield ChatStreamChunk(done=False, delta=self.canned_response.message.content)
        else:
            last_user = next(
                (m for m in reversed(request.messages) if m.role == "user"),
                None,
            )
            content = f"AI echo: {last_user.content}" if last_user else "AI echo: <empty>"
            yield ChatStreamChunk(done=False, delta=content)
        if self.canned_response is not None:
            yield ChatStreamChunk(done=True, response=self.canned_response)
        else:
            yield ChatStreamChunk(
                done=True,
                response=ChatResponse(
                    model=request.model,
                    message=ChatMessage(role="assistant", content="completed streamed response"),
                    prompt_eval_count=12,
                    eval_count=3,
                    total_duration_ns=500_000,
                ),
            )

    async def list_models(self) -> list[ModelInfo]:
        if self.raise_on is not None:
            exc = self.raise_on(None)
            if exc is not None:
                raise exc
        return list(self.canned_models)

    async def health(self) -> AIHealthStatus:
        if self.canned_health is not None:
            return self.canned_health
        return AIHealthStatus(
            reachable=True,
            active_model=self.canned_models[0].name if self.canned_models else None,
            models_available=[m.name for m in self.canned_models],
            last_checked_at=datetime.now(UTC),
        )
