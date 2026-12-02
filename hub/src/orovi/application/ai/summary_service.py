"""SummaryService — daily / weekly / monthly rollups stored in AISummary.

Per ADR-011 decision #5, the storage is a single :class:`AISummary`
table with a ``period_type`` enum. Generation is **on demand** —
the caller passes the period dates and the service either returns
the cached row or generates a new one.

The generated summary text is produced by the AI provider using a
summary-specific prompt. The service is responsible for:

1. Pulling every ``AIMessage`` in the period from the
   ``ConversationService``.
2. Building a chronological transcript.
3. Calling ``AIProvider.chat`` with the summary prompt.
4. Storing the response in :class:`AISummary` (uniqueness on
   ``(profile_id, period_type, period_start)``).
"""

from __future__ import annotations

import uuid
from collections.abc import Iterable
from datetime import UTC, date, datetime, timedelta
from typing import Any, Literal

from orovi.application.ai.conversation_service import ConversationService
from orovi.application.ai.prompts import build_summary_prompt
from orovi.infrastructure.ai.ai_provider import AIProvider
from orovi.infrastructure.ai.ai_types import (
    ChatMessage,
    ChatRequest,
)
from orovi.infrastructure.storage.table_store import TableStore

PeriodType = Literal["daily", "weekly", "monthly"]


class SummaryService:
    """On-demand daily / weekly / monthly summaries."""

    TABLE = "aisummary"

    def __init__(
        self,
        *,
        primary_store: TableStore,
        conversation_service: ConversationService,
        ai_provider: AIProvider,
        max_tokens: int = 4096,
    ) -> None:
        self._primary = primary_store
        self._conversations = conversation_service
        self._ai_provider = ai_provider
        self._max_tokens = max_tokens

    async def list_summaries(
        self,
        profile_id: uuid.UUID,
        *,
        period_type: PeriodType | None = None,
        limit: int = 20,
    ) -> list[dict[str, Any]]:
        """List cached summaries, optionally filtered by period type.

        SyncMixin's ``deleted_at`` filter is applied by
        :meth:`TableStore.list`; archived summaries are excluded.
        """

        filters: dict[str, Any] = {"profile_id": profile_id}
        if period_type is not None:
            filters["period_type"] = period_type
        rows = list(await self._primary.list(self.TABLE, filters=filters))
        rows.sort(
            key=lambda r: r.get("period_end") or r.get("period_start") or "",
            reverse=True,
        )
        return rows[:limit]

    async def get_summary(
        self,
        profile_id: uuid.UUID,
        *,
        period_type: PeriodType,
        period_start: date,
    ) -> dict[str, Any] | None:
        """Return a cached summary for the exact (profile, type, period)
        tuple or None if not present.
        """

        rows = list(
            await self._primary.list(
                self.TABLE,
                filters={
                    "profile_id": profile_id,
                    "period_type": period_type,
                    "period_start": period_start,
                },
            )
        )
        return rows[0] if rows else None

    async def get_or_generate(
        self,
        profile_id: uuid.UUID,
        *,
        period_type: PeriodType,
        period_start: date,
        period_end: date,
        model: str | None = None,
    ) -> dict[str, Any]:
        """Return a cached summary; generate one if missing.

        The provider call uses ``model`` if given, otherwise the
        first available model from the provider. The summary is
        persisted with the active ``model`` so re-requests hit the
        same cached row.
        """

        cached = await self.get_summary(
            profile_id, period_type=period_type, period_start=period_start
        )
        if cached is not None:
            return cached

        chosen_model = await self._resolve_model(profile_id, override=model)

        conversations = await self._conversations.list_conversations(profile_id, limit=200)
        messages: list[dict[str, Any]] = []
        for convo in conversations:
            cid = uuid.UUID(str(convo["id"]))
            msgs = await self._conversations.list_messages(cid, limit=200)
            messages.extend(msgs)
        messages.sort(key=lambda r: r.get("created_at") or "")
        messages = filter_messages_in_period(messages, period_start, period_end)

        transcript = format_transcript(messages)
        extract_user_facts(messages)

        prompt = build_summary_prompt(
            period_type=period_type,
            period_start=period_start,
            period_end=period_end,
            transcript=transcript or "(no conversations in this period)",
        )
        response = await self._ai_provider.chat(
            ChatRequest(
                messages=[ChatMessage(role="user", content=prompt)],
                model=chosen_model,
                temperature=0.4,
                max_tokens=min(600, self._max_tokens),
            )
        )
        content = response.message.content.strip()

        record: dict[str, Any] = {
            "profile_id": profile_id,
            "period_type": period_type,
            "period_start": period_start,
            "period_end": period_end,
            "content": content,
            "ai_model": chosen_model,
            "source_message_count": len(messages),
        }
        return await self._primary.insert(self.TABLE, record)

    async def _resolve_model(
        self,
        profile_id: uuid.UUID,
        *,
        override: str | None,
    ) -> str:
        """Resolve the model to use for summary generation."""

        if override:
            return override
        ai_settings_rows = list(
            await self._primary.list("ai_settings", filters={"profile_id": profile_id})
        )
        if ai_settings_rows:
            return str(ai_settings_rows[0]["active_model"])
        models = await self._ai_provider.list_models()
        if not models:
            raise RuntimeError("no AI provider models available; cannot generate summary")
        return models[0].name


def filter_messages_in_period(
    messages: Iterable[dict[str, Any]],
    start: date,
    end: date,
) -> list[dict[str, Any]]:
    """Filter messages whose ``created_at`` falls inside ``[start, end]``."""

    start_dt = datetime.combine(start, datetime.min.time(), tzinfo=UTC)
    end_dt = datetime.combine(end + timedelta(days=1), datetime.min.time(), tzinfo=UTC)
    result: list[dict[str, Any]] = []
    for msg in messages:
        raw = msg.get("created_at")
        if not raw:
            continue
        try:
            stamp = datetime.fromisoformat(str(raw).replace("Z", "+00:00"))
        except ValueError:
            continue
        if start_dt <= stamp < end_dt:
            result.append(msg)
    return result


def format_transcript(messages: list[dict[str, Any]]) -> str:
    """Render the message log as a chronological transcript."""

    rows: list[str] = []
    for msg in messages:
        role = str(msg.get("role") or "user")
        content: object = msg.get("content") or ""
        if not isinstance(content, str) or not content:
            continue
        rows.append(f"[{role}] {content}")
    return "\n".join(rows)


def extract_user_facts(messages: list[dict[str, Any]]) -> list[str]:
    """Heuristic detection of candidate long-term-memory sentences.

    The current heuristic flags messages starting with "I am",
    "I'm", "I prefer", "my name is", "I work at" — a future
    Slice will replace this with a model-driven extraction.
    Today the candidates are returned to the caller for review so
    we never silently write to the memory store.
    """

    cues = ("i am", "i'm", "i prefer", "my name is", "i work at", "i study")
    facts: list[str] = []
    for msg in messages:
        if msg.get("role") != "user":
            continue
        content = (msg.get("content") or "").strip()
        lowered = content.lower()
        if any(lowered.startswith(cue) for cue in cues):
            facts.append(content)
    return facts
