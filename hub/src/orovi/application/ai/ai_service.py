"""AIService — the orchestrator that ties every AI layer together.

Responsibilities:

1. Resolve the active model + temperature + max_tokens from the
   per-profile AISettings (with global defaults fallback).
2. Recall top-K memories via :class:`MemoryService` (bumping
   ``last_accessed_at`` via ADR-011).
3. Pull the recent conversation history
   (``HISTORY_FETCH_LIMIT`` messages) via :class:`ConversationService`.
4. Build the chat request via :class:`ContextBuilder`, enforcing
   the server-side proportional budget.
5. Call the AI provider (chat or stream_chat per ADR-012).
6. Persist the user message BEFORE the provider call so a downstream
   failure still leaves the conversation recoverable; persist the
   assistant message AFTER the provider call so we never record
   partial token accounting.
7. Track prompt + completion tokens in the AIMessage row per
   ADR-011 / ADR-012 wiring.
"""

from __future__ import annotations

import asyncio
import uuid
from collections.abc import AsyncIterator, Callable
from datetime import datetime
from typing import Any, Literal, Protocol, cast

from orovi.application.ai.context_builder import ContextBuilder, _estimate_tokens
from orovi.application.ai.conversation_service import ConversationService
from orovi.application.ai.memory_service import MemoryService
from orovi.application.ai.prompts import HISTORY_FETCH_LIMIT, JOURNAL_RECALL_K
from orovi.application.ai.summary_service import SummaryService
from orovi.application.journal.journal_service import JournalService
from orovi.infrastructure.ai.ai_provider import AIProvider
from orovi.infrastructure.ai.ai_types import (
    ChatMessage,
    ChatResponse,
    ChatStreamChunk,
)


class AISettingsReader(Protocol):
    async def get_or_default(self, profile_id: uuid.UUID) -> dict[str, Any]: ...


class AIServiceError(Exception):
    """Top-level AI service error so the route layer has a single
    exception to catch and translate to envelope error codes."""


class AIService:
    """The single entry point for the AI application layer."""

    def __init__(
        self,
        *,
        ai_provider: AIProvider,
        conversation_service: ConversationService,
        memory_service: MemoryService,
        summary_service: SummaryService,
        settings_service: AISettingsReader,
        journal_service: JournalService | None = None,
        context_builder: ContextBuilder | None = None,
        provider_for_model: Callable[[str], AIProvider] | None = None,
        history_fetch_limit: int = HISTORY_FETCH_LIMIT,
        growth_service: Any = None,
        workspace_context: Any = None,
    ) -> None:
        self._provider = ai_provider
        self._provider_for_model = provider_for_model or (lambda _model: ai_provider)
        self._conversations = conversation_service
        self._memories = memory_service
        self._summaries = summary_service
        self._settings = settings_service
        self._journals = journal_service
        self._context = context_builder or ContextBuilder()
        self._history_fetch_limit = history_fetch_limit
        self._growth = growth_service
        self._workspace = workspace_context

    # ---- chat ----------------------------------------------------------

    async def chat(
        self,
        profile_id: uuid.UUID,
        *,
        user_message: str,
        conversation_id: uuid.UUID | None = None,
        max_memories: int = 5,
    ) -> ChatResponse:
        """Run a non-streaming chat turn and persist the resulting pair
        of messages. Returns the parsed :class:`ChatResponse`."""

        conversation_id = await self._ensure_conversation(profile_id, conversation_id)

        history = await self._conversations.list_messages(
            conversation_id, limit=self._history_fetch_limit
        )

        # Phase 5: fetch memories AND journal-context hits in
        # parallel. asyncio.gather keeps the fetch wall-clock cost
        # at max(memory, journal) rather than sum; any journal
        # exception is swallowed (degrades to empty journal block)
        # so an FTS5 outage cannot break chat.
        memories, journal_hits = await asyncio.gather(
            self._memories.rank_top_k(profile_id, k=max_memories),
            self._fetch_journal_context(profile_id, user_message),
        )
        ai_settings = await self._settings.get_or_default(profile_id)

        result = self._context.build_chat_request(
            user_message=user_message,
            history=history,
            memories=memories,
            journal_context=journal_hits,
            model=ai_settings["active_model"],
            temperature=float(ai_settings.get("temperature") or 0.7),
            display_name=None,
            growth_context=await self._growth_context(profile_id),
            workspace_context=await self._workspace.build(profile_id, user_message)
            if self._workspace
            else None,
        )

        # Persist user message AFTER successful provider call to avoid orphans.
        # If provider fails, we don't persist the user message, keeping the
        # conversation clean. The user can retry and the message will be
        # re-sent as a new turn.
        response = await self._provider_for_model(result.request.model).chat(result.request)

        # Persist both messages in sequence. If assistant persists but user
        # fails (extremely unlikely), the conversation has an assistant
        # without user — but this is preferable to the reverse.
        await self._conversations.append_message(conversation_id, role="user", content=user_message)
        await self._persist_assistant_message(
            conversation_id=conversation_id,
            response=response,
        )
        await self._record_growth_use(profile_id)
        return response

    async def stream_chat(
        self,
        profile_id: uuid.UUID,
        *,
        user_message: str,
        conversation_id: uuid.UUID | None = None,
        max_memories: int = 5,
    ) -> AsyncIterator[ChatStreamChunk]:
        """Streaming sibling of :meth:`chat`. Persists the user
        message before yielding the first chunk; persists the
        assistant message after the provider completes. If the stream
        fails without producing a fallback response, the user message
        is deleted to avoid orphans.
        """

        conversation_id = await self._ensure_conversation(profile_id, conversation_id)
        user_msg_record = await self._conversations.append_message(
            conversation_id, role="user", content=user_message
        )
        user_msg_id = uuid.UUID(str(user_msg_record["id"]))

        history = await self._conversations.list_messages(
            conversation_id, limit=self._history_fetch_limit
        )
        prior_history = [m for m in history if (m.get("content") or "") != user_message]

        # Phase 5: same parallel memory+journal-context fetch pattern
        # as :meth:`chat`; an FTS5 outage must not break streaming.
        memories, journal_hits = await asyncio.gather(
            self._memories.rank_top_k(profile_id, k=max_memories),
            self._fetch_journal_context(profile_id, user_message),
        )
        ai_settings = await self._settings.get_or_default(profile_id)

        result = self._context.build_chat_request(
            user_message=user_message,
            history=prior_history,
            memories=memories,
            journal_context=journal_hits,
            model=ai_settings["active_model"],
            temperature=float(ai_settings.get("temperature") or 0.7),
            display_name=None,
            growth_context=await self._growth_context(profile_id),
            workspace_context=await self._workspace.build(profile_id, user_message)
            if self._workspace
            else None,
        )

        # Capture the final response so the ``finally`` can persist the
        # assistant message after the stream returns. If the provider
        # raises mid-stream (network drop, provider interruption, timeout fired
        # after the first chunk) before emitting ``done=True``, we
        # assemble a fallback :class:`ChatResponse` from the partial
        # chunks already arrived so the user-visible partial content is
        # not silently dropped.
        #
        # IMPORTANT: ``provider.stream_chat`` is an async generator
        # function (per the AIProvider Protocol + every concrete impl:
        # ``FakeAIProvider``, ``NullAIProvider``, ``OpenAICompatibleProvider``).
        # Calling it returns an ``AsyncGenerator`` object, NOT a
        # coroutine, so it must be iterated directly with ``async for``;
        # awaiting an async generator raises ``TypeError``.
        final_response: list[ChatResponse | None] = [None]
        accumulated_content: list[str] = []
        stream_failed_without_fallback = False

        try:
            provider = self._provider_for_model(result.request.model)
            async for chunk in provider.stream_chat(result.request):
                if chunk.done and chunk.response is not None:
                    response = chunk.response
                    # Some providers return a terminal frame with empty
                    # ``message.content`` — the actual text arrived in
                    # the delta frames. Prefer the accumulated content
                    # so the final chunk and the persisted message hold
                    # the full answer.
                    if not response.message.content and accumulated_content:
                        response = ChatResponse(
                            message=ChatMessage(
                                role="assistant",
                                content="".join(accumulated_content),
                            ),
                            model=response.model,
                            prompt_eval_count=response.prompt_eval_count,
                            eval_count=response.eval_count,
                            total_duration_ns=response.total_duration_ns,
                        )
                    final_response[0] = response
                    await self._record_growth_use(profile_id)
                    # Attach the real conversation id to the final
                    # chunk (the provider has no knowledge of it) so
                    # the client can continue the thread after
                    # streaming completes.
                    yield ChatStreamChunk(
                        done=True,
                        response=response,
                        conversation_id=conversation_id,
                    )
                    continue
                if chunk.done and chunk.error is not None:
                    yield chunk
                    continue
                if chunk.delta:
                    accumulated_content.append(chunk.delta)
                yield chunk
        except Exception:
            # Provider crashed mid-stream without emitting ``done``.
            # Build a fallback :class:`ChatResponse` from whatever the
            # caller already received so the ``finally`` below can
            # persist it. Re-raise so the route layer emits a final
            # NDJSON error chunk.
            if final_response[0] is None and accumulated_content:
                full_content = "".join(accumulated_content)
                # Estimate token counts since we don't have provider's authoritative numbers.
                # Use the request's messages to estimate prompt tokens.
                prompt_text = "\n".join(m.content for m in result.request.messages)
                estimated_prompt = _estimate_tokens(prompt_text)
                estimated_completion = _estimate_tokens(full_content)
                final_response[0] = ChatResponse(
                    message=ChatMessage(
                        role="assistant",
                        content=full_content,
                    ),
                    model=result.request.model,
                    prompt_eval_count=estimated_prompt,
                    eval_count=estimated_completion,
                    total_duration_ns=None,
                )
            else:
                # No fallback response possible - mark for cleanup
                stream_failed_without_fallback = True
            raise
        finally:
            if final_response[0] is not None:
                await self._persist_assistant_message(
                    conversation_id=conversation_id,
                    response=final_response[0],
                )
            elif stream_failed_without_fallback:
                # Clean up the orphaned user message
                await self._conversations.delete_message(conversation_id, user_msg_id)

    async def _record_growth_use(self, profile_id: Any) -> None:
        if self._growth:
            try:
                await self._growth.record_ai_use(profile_id)
            except Exception:
                from orovi.config import get_logger

                get_logger(__name__).warning("growth_ai_metric_failed")

    # ---- listings ------------------------------------------------------

    async def list_conversations(
        self, profile_id: uuid.UUID, *, limit: int = 20
    ) -> list[dict[str, Any]]:
        return await self._conversations.list_conversations(profile_id, limit=limit)

    async def get_conversation_messages(
        self, conversation_id: uuid.UUID, *, limit: int = 50
    ) -> list[dict[str, Any]]:
        return await self._conversations.list_messages(conversation_id, limit=limit)

    async def list_memories(
        self,
        profile_id: uuid.UUID,
        *,
        include_archived: bool = False,
        limit: int = 50,
    ) -> list[dict[str, Any]]:
        if include_archived:
            return await self._memories.list_archived(profile_id, limit=limit)
        return await self._memories.list_active(profile_id, limit=limit)

    async def store_memory(
        self,
        profile_id: uuid.UUID,
        *,
        category: str,
        key: str,
        value: dict[str, Any] | str | int | float | list[Any],
        importance: int = 5,
    ) -> dict[str, Any]:
        return await self._memories.store(
            profile_id,
            category=category,
            key=key,
            value=value,
            importance=importance,
        )

    async def archive_memory(
        self, memory_id: uuid.UUID, profile_id: uuid.UUID
    ) -> dict[str, Any] | None:
        return await self._memories.archive(memory_id, profile_id)

    # ---- summaries -----------------------------------------------------

    async def list_summaries(
        self,
        profile_id: uuid.UUID,
        *,
        period_type: str | None = None,
        limit: int = 20,
    ) -> list[dict[str, Any]]:
        valid: Literal["daily", "weekly", "monthly"] | None = (
            cast(Literal["daily", "weekly", "monthly"], period_type)
            if period_type in {"daily", "weekly", "monthly"}
            else None
        )
        return await self._summaries.list_summaries(profile_id, period_type=valid, limit=limit)

    async def get_or_generate_summary(
        self,
        profile_id: uuid.UUID,
        *,
        period_type: str,
        period_start: datetime,
        period_end: datetime,
        model: str | None = None,
    ) -> dict[str, Any]:
        valid_period: str = (
            period_type if period_type in {"daily", "weekly", "monthly"} else "daily"
        )
        return await self._summaries.get_or_generate(
            profile_id,
            period_type=valid_period,  # type: ignore[arg-type]
            period_start=period_start.date()
            if isinstance(period_start, datetime)
            else period_start,
            period_end=period_end.date() if isinstance(period_end, datetime) else period_end,
            model=model,
        )

    async def get_status(self) -> dict[str, Any]:
        """Return AI service status for widget."""
        health = await self._provider.health()
        return {
            "active_model": health.active_model or "unconfigured",
            "tier": "cloud",
            "queue_depth": 0,
            "avg_latency_ms": 0,
        }

    # ---- internals -----------------------------------------------------

    async def _growth_context(self, profile_id: uuid.UUID) -> str | None:
        if self._growth is None:
            return None
        from orovi.application.services.preference_service import PreferenceService

        prefs = PreferenceService(self._memories._primary)
        if (
            not await prefs.memory_allowed(profile_id)
            or not (await prefs.privacy(profile_id))["remember_goals"]
        ):
            return None
        context = await self._growth.ai_context(profile_id)
        return context if isinstance(context, str) else None

    async def _fetch_journal_context(
        self, profile_id: uuid.UUID, query: str
    ) -> list[dict[str, Any]]:
        """Phase 5 helper: fetch top-K FTS5 hits for ``query``.

        Returns ``[]`` when the journal subsystem is not wired
        (e.g. a unit test fixture that does not register a
        JournalService) or when the FTS5 query fails for any
        reason. The chat request must NEVER fail because the
        journal source is degraded; the ContextBuilder renders
        an empty journal block in that case.
        """

        if self._journals is None:
            return []

        from orovi.application.services.preference_service import PreferenceService

        preferences = PreferenceService(self._memories._primary)
        if not await preferences.journal_ai_allowed(profile_id):
            return []
        try:
            return await self._journals.search_for_context(
                profile_id, query=query, k=JOURNAL_RECALL_K
            )
        except Exception as exc:  # noqa: BLE001 — graceful degrade
            # Avoid recursive log noise: import get_logger locally.
            from orovi.config import get_logger

            get_logger(__name__).warning(
                "journal_context_fetch_failed",
                profile_id=str(profile_id),
                error=str(exc),
            )
            return []

    async def _ensure_conversation(
        self, profile_id: uuid.UUID, conversation_id: uuid.UUID | None
    ) -> uuid.UUID:
        if conversation_id is None:
            created = await self._conversations.create_conversation(profile_id)
            return uuid.UUID(str(created["id"]))
        existing = await self._conversations.get_conversation(conversation_id)
        if existing is None:
            raise AIServiceError(f"conversation {conversation_id} not found")
        if str(existing.get("profile_id", "")) != str(profile_id):
            raise AIServiceError(f"conversation {conversation_id} does not belong to {profile_id}")
        return conversation_id

    async def _persist_assistant_message(
        self,
        *,
        conversation_id: uuid.UUID,
        response: ChatResponse,
    ) -> None:
        await self._conversations.append_message(
            conversation_id,
            role="assistant",
            content=response.message.content,
            model=response.model,
            prompt_tokens=response.prompt_eval_count,
            completion_tokens=response.eval_count,
        )
