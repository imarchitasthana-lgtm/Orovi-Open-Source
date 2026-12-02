"""Phase 3 unit tests — final aligned version.

Signatures matched against the on-disk production code:

* :class:`orovi.infrastructure.ai.ai_types.AIHealthStatus` — fields ``reachable``,
  ``active_model``, ``models_available``, ``last_checked_at``, ``error``.
* :class:`orovi.infrastructure.ai.ai_types.ModelInfo` — fields ``name``,
  ``size_bytes``, ``family``.
* :class:`orovi.infrastructure.ai.fake_ai_provider.FakeAIProvider` — ctor
  accepts ``canned_response``, ``canned_models``, ``canned_health``,
  ``canned_streamed_deltas``, ``raise_on``, ``calls``, ``stream_calls``.
* :class:`orovi.infrastructure.ai.null_ai_provider.NullAIProvider.chat`
  raises :class:`AIUnavailableError`; ``stream_chat`` emits a single
  terminal error chunk; ``health().reachable`` is False.
* :class:`orovi.application.ai.context_builder.ContextBuildResult` —
  ``request``, ``estimated_tokens``, ``truncated_history_messages``. The
  request includes a SYSTEM prompt + memory block + history + user message,
  so ``request.messages`` may include the system prompt as the first entry.
* :class:`orovi.application.ai.summary_service.SummaryService` — ctor
  takes ``(primary_store, conversation_service, ai_provider)``.  three args.
* :class:`orovi.application.ai.memory_service.MemoryService._score_row`
  parses ``last_accessed_at`` / ``created_at`` via
  ``datetime.fromisoformat`` so test rows MUST store ISO strings, not
  ``datetime`` objects.
* :class:`orovi.application.ai.ai_service.AIService` — ctor kwargs are
  ``ai_provider``, ``conversation_service``, ``memory_service``,
  ``summary_service``, ``settings_service``, optional ``context_builder``,
  optional ``history_fetch_limit``.

Coverage: Protocol narrowness, FakeAIProvider streaming determinism,
NullAIProvider no-op + chat-raises, AIHealthCache TTL invalidation + manual
invalidation, ContextBuilder proportional budget + system prompt,
MemoryService archive-filter + recency-weighted ranking with ISO-string
parsing, SummaryService cache-first (3-arg ctor with conversation service
stub), AIService-chat user-before-provider order invariant,
AIService-stream_chat user-before-first-yield STRICT-ORDER invariant,
AIService-stream_chat crash safety with partial persistence via outer
``finally:`` and re-raise.

ADR-009 preservation (``application/ai/`` never references
``cache_store``) is enforced by ``tests/unit/test_storage_split.py``.
"""

from __future__ import annotations

import asyncio
import uuid
from collections.abc import AsyncIterator
from datetime import UTC, datetime, timedelta
from typing import Any

import pytest

from orovi.application.ai.ai_service import AIService
from orovi.application.ai.context_builder import ContextBuilder
from orovi.application.ai.memory_service import MemoryService
from orovi.application.ai.summary_service import SummaryService
from orovi.infrastructure.ai.ai_provider import AIProvider
from orovi.infrastructure.ai.ai_types import (
    AIHealthStatus,
    AIUnavailableError,
    ChatMessage,
    ChatRequest,
    ChatResponse,
    ChatStreamChunk,
    ModelInfo,
)
from orovi.infrastructure.ai.fake_ai_provider import FakeAIProvider
from orovi.infrastructure.ai.health_cache import AIHealthCache
from orovi.infrastructure.ai.null_ai_provider import NullAIProvider
from orovi.infrastructure.storage.table_store import TableStore

# ----------------------------------------------------------------------
# Protocol narrowness
# ----------------------------------------------------------------------


@pytest.mark.parametrize(
    "provider",
    [FakeAIProvider(), NullAIProvider()],
)
def test_provider_narrowness_via_isinstance(provider: object) -> None:
    assert isinstance(provider, AIProvider)


# ----------------------------------------------------------------------
# FakeAIProvider determinism
# ----------------------------------------------------------------------


@pytest.mark.asyncio
async def test_fake_provider_streams_canned_deltas_then_done() -> None:
    fake = FakeAIProvider(
        canned_streamed_deltas=["Hello", ", ", "world", "!"],
        canned_response=ChatResponse(
            model="fake-model",
            message=ChatMessage(role="assistant", content=""),
        ),
    )
    req = ChatRequest(
        messages=[ChatMessage(role="user", content="hi")],
        model="fake-model",
        temperature=0.0,
    )

    chunks = [chunk async for chunk in fake.stream_chat(req)]
    deltas = [c.delta for c in chunks if c.delta]
    assert deltas == ["Hello", ", ", "world", "!"]
    final = next(c for c in chunks if c.done)
    assert final.response is not None
    assert final.response.model == "fake-model"

    response = await fake.chat(req)
    assert response.model == "fake-model"


@pytest.mark.asyncio
async def test_fake_provider_models_and_health() -> None:
    fake = FakeAIProvider()
    models = await fake.list_models()
    assert isinstance(models, list)
    assert all(isinstance(m, ModelInfo) for m in models)
    assert all(isinstance(m.name, str) for m in models)

    health = await fake.health()
    assert isinstance(health, AIHealthStatus)
    assert health.reachable is True


# ----------------------------------------------------------------------
# NullAIProvider no-op shape
# ----------------------------------------------------------------------


@pytest.mark.asyncio
async def test_null_provider_chat_raises_and_health_unreachable() -> None:
    null = NullAIProvider()
    req = ChatRequest(
        messages=[ChatMessage(role="user", content="hi")],
        model="--",
        temperature=0.0,
    )

    with pytest.raises(AIUnavailableError):
        await null.chat(req)

    chunks = [chunk async for chunk in null.stream_chat(req)]
    assert len(chunks) == 1
    assert chunks[0].done is True
    assert chunks[0].delta is None
    assert chunks[0].error is not None

    models = await null.list_models()
    assert models == []

    health = await null.health()
    assert health.reachable is False


# ----------------------------------------------------------------------
# AIHealthCache TTL invalidation
# ----------------------------------------------------------------------


class _TickProvider:
    """Provider whose health() returns whatever ``tick`` says it should."""

    def __init__(self) -> None:
        self.calls = 0

    async def health(self) -> AIHealthStatus:
        self.calls += 1
        now = datetime.now(UTC)
        return AIHealthStatus(
            reachable=True,
            active_model="m",
            models_available=["m"],
            last_checked_at=now,
            error=f"call #{self.calls}",
        )

    async def chat(self, request: ChatRequest) -> ChatResponse:  # pragma: no cover
        raise NotImplementedError

    def stream_chat(  # pragma: no cover
        self, request: ChatRequest
    ) -> AsyncIterator[ChatStreamChunk]:
        raise NotImplementedError

    async def list_models(self) -> list[ModelInfo]:  # pragma: no cover
        return []


@pytest.mark.asyncio
async def test_health_cache_ttl_invalidates_after_expiry() -> None:
    provider = _TickProvider()
    cache = AIHealthCache(provider, ttl_seconds=0.1)

    first = await cache.get()
    second = await cache.get()
    assert first.error == second.error
    assert provider.calls == 1

    await asyncio.sleep(0.25)
    third = await cache.get()
    assert third.error != first.error
    assert provider.calls == 2


@pytest.mark.asyncio
async def test_health_cache_invalidate_forces_refresh() -> None:
    provider = _TickProvider()
    cache = AIHealthCache(provider, ttl_seconds=10.0)

    await cache.get()
    assert provider.calls == 1
    cache.invalidate()
    await cache.get()
    assert provider.calls == 2


# ----------------------------------------------------------------------
# ContextBuilder budget enforcement + system prompt presence
# ----------------------------------------------------------------------


def test_context_builder_includes_system_prompt_at_message_position_zero() -> None:
    builder = ContextBuilder()
    result = builder.build_chat_request(
        user_message="hi",
        history=[],
        memories=[],
        model="m",
        temperature=0.0,
        display_name=None,
    )
    # The first message is always the system prompt.
    assert result.request.messages[0].role == "system"
    assert "Orovi" in result.request.messages[0].content


def test_context_builder_drops_oldest_history_on_overflow() -> None:
    """A history that exceeds the history budget gets the oldest messages
    dropped (server-side enforcement of the proportional token split)."""

    # total_tokens=512 forces the overflow gate unambiguously:
    # system (~180 tokens) + history row (1000 tokens) +
    # BUDGET_CURRENT_USER_TOKENS (1000) = 2180 > 512 -> break, prior dropped.
    builder = ContextBuilder(total_tokens=512)
    # 4000-char prior message roughly = ~1000 tokens.
    long_history = [{"role": "user", "content": "x" * 4000}]
    result = builder.build_chat_request(
        user_message="latest",
        history=long_history,
        memories=[],
        model="m",
        temperature=0.0,
        display_name=None,
    )
    # With total_tokens=512 the 1000-token prior cannot fit alongside
    # the system prompt + current user + assistant tail, so it is dropped.
    assert result.truncated_history_messages >= 1
    # The user's latest message must still be present.
    assert any(m.role == "user" and m.content == "latest" for m in result.request.messages)


def test_context_builder_keeps_short_history_within_budget() -> None:
    builder = ContextBuilder()
    short_history = [
        {"role": "user", "content": "small prior question"},
        {"role": "assistant", "content": "small prior answer"},
    ]
    result = builder.build_chat_request(
        user_message="next",
        history=short_history,
        memories=[],
        model="m",
        temperature=0.0,
        display_name=None,
    )
    assert result.truncated_history_messages == 0
    # system + 2 history + user = 4 messages.
    assert len(result.request.messages) == 4
    assert any(m.role == "user" and m.content == "next" for m in result.request.messages)


# ----------------------------------------------------------------------
# MemoryService: filter + ranking (timestamps stored as ISO strings)
# ----------------------------------------------------------------------


class _InMemoryTableStore(TableStore):
    """Minimal in-memory TableStore for service-level tests."""

    def __init__(self) -> None:
        self.rows: dict[str, dict[uuid.UUID, dict[str, Any]]] = {}

    async def insert(self, table: str, data: dict[str, Any]) -> dict[str, Any]:
        if table not in self.rows:
            self.rows[table] = {}
        row = dict(data)
        row.setdefault("id", uuid.uuid4())
        self.rows[table][uuid.UUID(str(row["id"]))] = row
        return row

    async def update(
        self, table: str, id: uuid.UUID, data: dict[str, Any]
    ) -> dict[str, Any] | None:
        row = self.rows.get(table, {}).get(id)
        if row is None:
            return None
        row.update(data)
        return row

    async def get(self, table: str, id: uuid.UUID) -> dict[str, Any] | None:
        return self.rows.get(table, {}).get(id)

    async def list(
        self,
        table: str,
        *,
        filters: dict[str, Any] | None = None,
        limit: int | None = None,
    ) -> list[dict[str, Any]]:
        rows = list(self.rows.get(table, {}).values())
        if filters:
            for key, target in filters.items():
                rows = [r for r in rows if r.get(key) == target]
        rows.sort(key=lambda r: str(r.get("id") or ""))
        if limit is not None:
            rows = rows[:limit]
        return rows

    async def delete(self, table: str, id: uuid.UUID) -> bool:
        return self.rows.get(table, {}).pop(id, None) is not None


def _iso(dt: datetime) -> str:
    """ISO-format a datetime so MemoryService._parse_iso can read it."""

    return dt.isoformat()


def _memory_row_iso(
    profile_id: uuid.UUID,
    *,
    importance: int,
    is_archived: bool = False,
    last_accessed_at: str | None = None,
    created_at: str | None = None,
) -> dict[str, Any]:
    now_iso = _iso(datetime.now(UTC))
    return {
        "id": uuid.uuid4(),
        "profile_id": profile_id,
        "key": "k",
        "value": {"text": "v"},
        "category": "general",
        "importance": importance,
        "is_archived": is_archived,
        "last_accessed_at": last_accessed_at,
        "created_at": created_at or now_iso,
        "updated_at": now_iso,
    }


@pytest.mark.asyncio
async def test_memory_service_list_active_excludes_archived() -> None:
    store = _InMemoryTableStore()
    pid = uuid.uuid4()
    now_iso = _iso(datetime.now(UTC))
    await store.insert(
        "ai_memory",
        _memory_row_iso(pid, importance=1, is_archived=False, created_at=now_iso),
    )
    await store.insert(
        "ai_memory",
        _memory_row_iso(pid, importance=2, is_archived=True, created_at=now_iso),
    )

    svc = MemoryService(store)  # type: ignore[arg-type]
    rows = await svc.list_active(pid)
    assert len(rows) == 1
    assert rows[0]["importance"] == 1


@pytest.mark.asyncio
async def test_memory_service_rank_top_k_ranked_by_recency_weighted_importance() -> None:
    """Fresh memory beats stale memory even when the stale memory has a
    higher importance, because ``score = importance * 1/(days+1)``."""

    store = _InMemoryTableStore()
    pid = uuid.uuid4()
    stale_at = _iso(datetime.now(UTC) - timedelta(days=30))
    fresh_at = _iso(datetime.now(UTC) - timedelta(seconds=1))
    stale = _memory_row_iso(
        pid,
        importance=9,
        last_accessed_at=stale_at,
        created_at=stale_at,
    )
    fresh = _memory_row_iso(
        pid,
        importance=3,
        last_accessed_at=fresh_at,
        created_at=fresh_at,
    )
    await store.insert("ai_memory", stale)
    await store.insert("ai_memory", fresh)

    svc = MemoryService(store)  # type: ignore[arg-type]
    ranked = await svc.rank_top_k(pid, k=2)
    assert ranked[0]["id"] == fresh["id"]


# ----------------------------------------------------------------------
# SummaryService: cache-first (3-arg ctor)
# ----------------------------------------------------------------------


class _FixedModelProvider:
    def __init__(self, models: list[str]) -> None:
        self._models = [ModelInfo(name=name) for name in models]
        self.chat_calls = 0

    async def list_models(self) -> list[ModelInfo]:
        return self._models

    async def health(self) -> AIHealthStatus:  # pragma: no cover
        return AIHealthStatus(
            reachable=True,
            active_model="m",
            models_available=["m"],
            last_checked_at=datetime.now(UTC),
            error=None,
        )

    async def chat(self, request: ChatRequest) -> ChatResponse:
        self.chat_calls += 1
        return ChatResponse(
            message=ChatMessage(role="assistant", content="-summary-"),
            model=request.model,
        )

    def stream_chat(  # pragma: no cover
        self, request: ChatRequest
    ) -> AsyncIterator[ChatStreamChunk]:
        raise NotImplementedError


class _StubConversations:
    def __init__(self) -> None:
        self.calls = 0

    async def list_conversations(
        self, profile_id: uuid.UUID, *, limit: int = 20
    ) -> list[dict[str, Any]]:
        self.calls += 1
        return []

    async def list_messages(
        self, conversation_id: uuid.UUID, *, limit: int = 20
    ) -> list[dict[str, Any]]:
        return []


@pytest.mark.asyncio
async def test_summary_service_cache_hit_skips_provider() -> None:
    store = _InMemoryTableStore()
    pid = uuid.uuid4()
    today = datetime.now(UTC).date()
    await store.insert(
        "aisummary",
        {  # SummaryService.TABLE is "aisummary" — NOT "ai_summary"
            "id": uuid.uuid4(),
            "profile_id": pid,
            "period_type": "daily",
            "period_start": today,
            "period_end": today,
            "content": "cached",
            "ai_model": "m",
        },
    )
    provider = _FixedModelProvider(["m"])
    svc = SummaryService(
        primary_store=store, conversation_service=_StubConversations(), ai_provider=provider
    )  # type: ignore[arg-type]
    row = await svc.get_or_generate(pid, period_type="daily", period_start=today, period_end=today)
    assert row["content"] == "cached"
    assert provider.chat_calls == 0


@pytest.mark.asyncio
async def test_summary_service_cache_miss_invokes_provider_and_caches() -> None:
    store = _InMemoryTableStore()
    pid = uuid.uuid4()
    yesterday = datetime.now(UTC).date() - timedelta(days=1)
    provider = _FixedModelProvider(["m"])
    svc = SummaryService(
        primary_store=store, conversation_service=_StubConversations(), ai_provider=provider
    )  # type: ignore[arg-type]
    row = await svc.get_or_generate(
        pid, period_type="daily", period_start=yesterday, period_end=yesterday
    )
    assert row["content"] == "-summary-"
    assert provider.chat_calls == 1
    # Second lookup hits the newly-cached row.
    row2 = await svc.get_or_generate(
        pid, period_type="daily", period_start=yesterday, period_end=yesterday
    )
    assert row2["content"] == "-summary-"
    assert provider.chat_calls == 1


# ----------------------------------------------------------------------
# AIService: chat + stream_chat persistence invariants
# ----------------------------------------------------------------------
class _RecordingAIServiceDeps:
    """Records call order of the inner services so tests can assert persistence order."""

    def __init__(self, provider: AIProvider, *, log: list[str] | None = None) -> None:
        self.calls: list[str] = log if log is not None else []
        self._provider = provider

    @property
    def conversations(self) -> _StubConversationsFull:
        return _StubConversationsFull(self.calls)

    @property
    def memories(self) -> _StubMemories:
        return _StubMemories(self.calls)

    @property
    def summaries(self) -> _StubSummaries:
        return _StubSummaries(self.calls)

    @property
    def settings(self) -> _StubAISettings:
        return _StubAISettings(self.calls)

    @property
    def context(self) -> ContextBuilder:
        return ContextBuilder()

    @property
    def provider(self) -> AIProvider:
        return self._provider


class _StubConversationsFull:
    def __init__(self, log: list[str]) -> None:
        self._log = log

    async def get_conversation(self, conversation_id: uuid.UUID) -> dict[str, Any]:
        self._log.append(f"get_conversation:{conversation_id}")
        return {"id": conversation_id, "profile_id": uuid.uuid4()}

    async def create_conversation(self, profile_id: uuid.UUID) -> dict[str, Any]:
        new_id = uuid.uuid4()
        self._log.append(f"create_conversation:{new_id}")
        return {"id": new_id, "profile_id": profile_id}

    async def append_message(
        self,
        conversation_id: uuid.UUID,
        *,
        role: str,
        content: str,
        model: str | None = None,
        prompt_tokens: int | None = None,
        completion_tokens: int | None = None,
    ) -> dict[str, Any]:
        self._log.append(f"append_message:{role}:{content!r}")
        return {
            "id": uuid.uuid4(),
            "conversation_id": conversation_id,
            "role": role,
            "content": content,
            "model": model,
            "prompt_tokens": prompt_tokens,
            "completion_tokens": completion_tokens,
        }

    async def list_messages(
        self, conversation_id: uuid.UUID, *, limit: int = 20
    ) -> list[dict[str, Any]]:
        self._log.append(f"list_messages:{conversation_id}:{limit}")
        return []

    async def list_conversations(
        self, profile_id: uuid.UUID, *, limit: int = 20
    ) -> list[dict[str, Any]]:
        self._log.append(f"list_conversations:{profile_id}")
        return []


class _StubMemories:
    def __init__(self, log: list[str]) -> None:
        self._log = log

    async def rank_top_k(self, profile_id: uuid.UUID, *, k: int = 5) -> list[dict[str, Any]]:
        self._log.append(f"rank_top_k:{profile_id}:{k}")
        return []

    async def store(
        self,
        profile_id: uuid.UUID,
        *,
        category: str,
        key: str,
        value: Any,
        importance: int = 5,
    ) -> dict[str, Any]:
        return {"id": uuid.uuid4()}

    async def archive(self, memory_id: uuid.UUID) -> dict[str, Any] | None:
        return None

    async def list_active(self, profile_id: uuid.UUID, *, limit: int = 20) -> list[dict[str, Any]]:
        return []

    async def list_archived(
        self, profile_id: uuid.UUID, *, limit: int = 20
    ) -> list[dict[str, Any]]:
        return []


class _StubSummaries:
    def __init__(self, log: list[str]) -> None:
        self._log = log

    async def list_summaries(
        self,
        profile_id: uuid.UUID,
        *,
        period_type: Any | None = None,
        limit: int = 20,
    ) -> list[dict[str, Any]]:
        return []

    async def get_or_generate(
        self,
        profile_id: uuid.UUID,
        *,
        period_type: Any,
        period_start: Any,
        period_end: Any,
        model: str | None = None,
    ) -> dict[str, Any]:
        return {"summary_text": "x"}


class _StubAISettings:
    def __init__(self, log: list[str]) -> None:
        self._log = log

    async def get_or_default(self, profile_id: uuid.UUID) -> dict[str, Any]:
        return {"active_model": "m", "temperature": 0.7}

    async def update(
        self,
        profile_id: uuid.UUID,
        *,
        active_model: str | None = None,
        temperature: float | None = None,
    ) -> dict[str, Any]:
        return {"active_model": active_model or "m", "temperature": temperature or 0.7}


class _OrderMarkingEchoProvider(AIProvider):
    """Provider that logs a ``stream_called`` marker the first time
    ``stream_chat`` is invoked so the test can verify the order between
    AIService's user-message append and the first streaming event."""

    def __init__(self, log: list[str]) -> None:
        self._log = log

    async def health(self) -> AIHealthStatus:
        return AIHealthStatus(
            reachable=True,
            active_model="m",
            models_available=["m"],
            last_checked_at=datetime.now(UTC),
            error=None,
        )

    async def chat(self, request: ChatRequest) -> ChatResponse:
        self._log.append("provider:chat")
        return ChatResponse(
            message=ChatMessage(role="assistant", content="ok"),
            model=request.model,
        )

    def stream_chat(self, request: ChatRequest) -> AsyncIterator[ChatStreamChunk]:
        self._log.append("provider:stream_chat_called")

        async def _gen() -> AsyncIterator[ChatStreamChunk]:
            self._log.append("provider:stream_first_iteration")
            yield ChatStreamChunk(
                done=True,
                response=ChatResponse(
                    message=ChatMessage(role="assistant", content="ok"),
                    model=request.model,
                ),
            )

        return _gen()

    async def list_models(self) -> list[ModelInfo]:
        return []


def _build_service(deps: _RecordingAIServiceDeps) -> AIService:
    return AIService(
        ai_provider=deps.provider,
        conversation_service=deps.conversations,
        memory_service=deps.memories,
        summary_service=deps.summaries,
        settings_service=deps.settings,
        context_builder=deps.context,
    )


@pytest.mark.asyncio
async def test_chat_persists_user_message_after_successful_provider_call() -> None:
    """``append_message(user, ...)`` MUST run AFTER successful ``provider.chat``
    to avoid orphaned user messages when the provider fails."""

    log: list[str] = []
    deps = _RecordingAIServiceDeps(_OrderMarkingEchoProvider(log), log=log)
    service = _build_service(deps)
    await service.chat(uuid.uuid4(), user_message="hi")

    chat_provider_idx = log.index("provider:chat")
    append_idx = log.index("append_message:user:'hi'")
    assistant_idx = log.index("append_message:assistant:'ok'")
    assert 0 <= chat_provider_idx < append_idx < assistant_idx


@pytest.mark.asyncio
async def test_stream_chat_persists_user_message_before_first_yield() -> None:
    """``append_message(user, ...)`` MUST run BEFORE the first iteration
    of the provider stream. STRICT order assertion."""

    log: list[str] = []
    deps = _RecordingAIServiceDeps(_OrderMarkingEchoProvider(log), log=log)
    service = _build_service(deps)
    chunks = [chunk async for chunk in service.stream_chat(uuid.uuid4(), user_message="hi")]
    assert chunks
    append_idx = log.index("append_message:user:'hi'")
    stream_called_idx = log.index("provider:stream_chat_called")
    first_iter_idx = log.index("provider:stream_first_iteration")
    assert 0 <= append_idx < stream_called_idx < first_iter_idx


@pytest.mark.asyncio
async def test_stream_chat_crash_safety_persists_partial_and_reraises() -> None:
    """Provider raises AFTER the first delta chunk -> partial response
    persisted BY THE OUTER ``finally:``, then the exception re-raises so
    the route layer's ``except`` emits a final NDJSON error chunk."""

    class _CrashAfterFirstProvider(AIProvider):
        async def health(self) -> AIHealthStatus:
            return AIHealthStatus(
                reachable=True,
                active_model="m",
                models_available=["m"],
                last_checked_at=datetime.now(UTC),
                error=None,
            )

        async def chat(self, request: ChatRequest) -> ChatResponse:  # pragma: no cover
            raise NotImplementedError

        def stream_chat(self, request: ChatRequest) -> AsyncIterator[ChatStreamChunk]:
            async def _gen() -> AsyncIterator[ChatStreamChunk]:
                yield ChatStreamChunk(done=False, delta="partial ")
                # Provider crashes mid-stream WITHOUT a ``done=True`` chunk.
                raise AIUnavailableError("boom")

            return _gen()

        async def list_models(self) -> list[ModelInfo]:
            return []

    log: list[str] = []
    deps = _RecordingAIServiceDeps(_CrashAfterFirstProvider())
    deps.calls = log  # route the crash test through the same log
    service = _build_service(deps)

    with pytest.raises(AIUnavailableError):
        async for _ in service.stream_chat(uuid.uuid4(), user_message="hi"):
            pass

    # Crash-safety invariant: the partial assistant message was persisted
    # BEFORE the exception propagated to the caller.
    assert "append_message:user:'hi'" in log
    assert "append_message:assistant:'partial '" in log
