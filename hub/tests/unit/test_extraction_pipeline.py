"""Phase 5 JournalExtractionPipeline unit tests.

Exercises the response parser + the per-tuple validator + the
category mapping. The async ``run_for`` path uses the
:class:`FakeAIProvider` so no live Ollama is required; failures
across provider / parse / per-tuple / store paths are all
exercised and confirmed to never raise out of the pipeline.
"""

from __future__ import annotations

import uuid
from datetime import UTC, datetime

from orovi.application.ai.memory_service import MemoryService
from orovi.application.journal.extraction_pipeline import (
    CATEGORY_TO_IMPORTANCE,
    CONCEPT_TO_CATEGORY,
    JournalExtractionPipeline,
)
from orovi.application.journal.journal_service import JournalService
from orovi.config import Settings
from orovi.infrastructure.ai.ai_types import (
    ChatMessage,
    ChatResponse,
)

# ---------------------------------------------------------------------------
# Pure-function parsing
# ---------------------------------------------------------------------------


def test_parse_response_handles_bare_json_array() -> None:
    from orovi.application.journal.extraction_pipeline import (
        _parse_extraction_response,
    )

    raw = '[{"category":"goal","key":"morning_walk","value":{"freq":"daily"},"importance":7}]'
    parsed = _parse_extraction_response(raw)
    assert parsed is not None
    assert len(parsed) == 1
    assert parsed[0]["category"] == "goal"


def test_parse_response_handles_prose_around_array() -> None:
    from orovi.application.journal.extraction_pipeline import (
        _parse_extraction_response,
    )

    raw = (
        "Here are the extracted memories:\n\n"
        '[{"category":"habit","key":"journaling","value":{"freq":"daily"},"importance":6}]\n\n'
        "Done."
    )
    parsed = _parse_extraction_response(raw)
    assert parsed is not None
    assert parsed[0]["category"] == "habit"


def test_parse_response_handles_code_fence() -> None:
    from orovi.application.journal.extraction_pipeline import (
        _parse_extraction_response,
    )

    raw = (
        "```json\n"
        '[{"category":"family","key":"sister","value":{"name":"Anna"},"importance":5}]\n'
        "```"
    )
    parsed = _parse_extraction_response(raw)
    assert parsed is not None
    assert parsed[0]["key"] == "sister"


def test_parse_response_returns_none_on_garbage() -> None:
    from orovi.application.journal.extraction_pipeline import (
        _parse_extraction_response,
    )

    raw = "I cannot extract memories from this text."
    parsed = _parse_extraction_response(raw)
    assert parsed is None


# ---------------------------------------------------------------------------
# Per-tuple validation
# ---------------------------------------------------------------------------


def test_validate_tuple_accepts_well_formed() -> None:
    from orovi.application.journal.extraction_pipeline import _validate_tuple

    assert _validate_tuple(
        {
            "category": "goal",
            "key": "morning_walk",
            "value": {"freq": "daily"},
            "importance": 7,
        }
    )
    assert _validate_tuple(
        {
            "category": "habit",
            "key": "journaling",
            "value": "extra plain string",
            "importance": 6,
        }
    )


def test_validate_tuple_rejects_bad_importance() -> None:
    from orovi.application.journal.extraction_pipeline import _validate_tuple

    assert not _validate_tuple({"category": "goal", "key": "x", "value": {}, "importance": 99})
    assert not _validate_tuple({"category": "goal", "key": "x", "value": {}, "importance": 0})


def test_validate_tuple_rejects_blank_key() -> None:
    from orovi.application.journal.extraction_pipeline import _validate_tuple

    assert not _validate_tuple({"category": "goal", "key": "", "value": {}, "importance": 5})
    assert not _validate_tuple({"category": "goal", "key": "  ", "value": {}, "importance": 5})


def test_validate_tuple_rejects_non_scalar_value() -> None:
    from orovi.application.journal.extraction_pipeline import _validate_tuple

    assert not _validate_tuple({"category": "goal", "key": "x", "value": object(), "importance": 5})


def test_resolve_category_uses_concept_map_then_extr_list() -> None:
    from orovi.application.journal.extraction_pipeline import (
        EXTRACTION_CATEGORIES,
        _resolve_category,
    )

    assert _resolve_category("goal") == "goal"
    assert _resolve_category("long_term_goal") == "goal"
    assert _resolve_category("recurring_habit") == "habit"
    assert _resolve_category("unknown_kind") is None
    assert set(CONCEPT_TO_CATEGORY.values()).issubset(set(EXTRACTION_CATEGORIES))


def test_resolve_importance_falls_back_to_category_default() -> None:
    from orovi.application.journal.extraction_pipeline import _resolve_importance

    assert _resolve_importance("goal", 7) == 7
    assert _resolve_importance("goal", None) == CATEGORY_TO_IMPORTANCE["goal"]
    assert _resolve_importance("habit", 99) == CATEGORY_TO_IMPORTANCE["habit"]


# ---------------------------------------------------------------------------
# End-to-end run_for with a programmable FakeAIProvider
# ---------------------------------------------------------------------------


class _ScriptedAIProvider:
    """Minimal stand-in for AIProvider returning a single canned chat
    response. Imported here so the unit test can swap
    ``JournalExtractionPipeline._ai`` without touching the real
    provider code path.
    """

    def __init__(self, content: str, *, raise_exc: Exception | None = None) -> None:
        self._content = content
        self._raise = raise_exc

    async def chat(self, request):  # type: ignore[no-untyped-def]
        if self._raise is not None:
            raise self._raise
        return ChatResponse(
            model="test-model",
            message=ChatMessage(role="assistant", content=self._content),
        )

    async def stream_chat(self, request):  # type: ignore[no-untyped-def]
        yield ChatResponse(
            model="", message=ChatMessage(role="assistant", content="")
        ).as_chunk()  # orovi; not invoked by extraction

    async def list_models(self):  # type: ignore[no-untyped-def]
        from orovi.infrastructure.ai.ai_types import ModelInfo

        return [ModelInfo(name="test-model")]

    async def health(self):  # type: ignore[no-untyped-def]
        from orovi.infrastructure.ai.ai_types import AIHealthStatus

        return AIHealthStatus(
            reachable=True,
            active_model="test-model",
            models_available=["test-model"],
            last_checked_at=datetime.now(UTC),
        )


async def test_run_for_extracts_and_persists_memories(
    journal_service: JournalService, profile_id: uuid.UUID
) -> None:
    """End-to-end: a saved entry's content triggers LLM extraction;
    ``MemoryService.store`` is called for every validated tuple."""

    settings = Settings(SUPABASE_JWT_SECRET="x", HUB_JWT_SECRET="x")
    memory_service = MemoryService(journal_service._primary)
    pipeline = JournalExtractionPipeline(
        ai_provider=_ScriptedAIProvider(
            '[{"category":"goal","key":"morning_walk","value":{"freq":"daily"},"importance":8}]'
        ),
        memory_service=memory_service,
        journal_service=journal_service,
        settings=settings,
    )
    entry = await journal_service.get_or_create_today(profile_id)
    entry_id = uuid.UUID(str(entry["id"]))
    await journal_service.save_full(
        profile_id=profile_id,
        entry_id=entry_id,
        content="Started walking every morning.",
        client_revision_id=None,
    )
    stats = await pipeline.run_for(entry_id)
    assert stats.failed is False
    assert stats.memories_created == 1
    assert stats.memories_skipped_invalid == 0
    row = await journal_service._primary.get(JournalService.TABLE, entry_id)
    assert row["extraction_status"] == "completed"


async def test_run_for_marks_failed_on_provider_error(
    journal_service: JournalService, profile_id: uuid.UUID
) -> None:
    settings = Settings(SUPABASE_JWT_SECRET="x", HUB_JWT_SECRET="x")
    memory_service = MemoryService(journal_service._primary)
    pipeline = JournalExtractionPipeline(
        ai_provider=_ScriptedAIProvider("", raise_exc=RuntimeError("provider down")),
        memory_service=memory_service,
        journal_service=journal_service,
        settings=settings,
    )
    entry = await journal_service.get_or_create_today(profile_id)
    entry_id = uuid.UUID(str(entry["id"]))
    await journal_service.save_full(
        profile_id=profile_id, entry_id=entry_id, content="x", client_revision_id=None
    )
    stats = await pipeline.run_for(entry_id)
    assert stats.failed is True
    assert stats.error is not None
    row = await journal_service._primary.get(JournalService.TABLE, entry_id)
    assert row["extraction_status"] == "failed"


async def test_run_for_drops_invalid_tuples_but_succeeds(
    journal_service: JournalService, profile_id: uuid.UUID
) -> None:
    """One good tuple + one bad tuple → 1 created, 1 skipped, no failure."""

    settings = Settings(SUPABASE_JWT_SECRET="x", HUB_JWT_SECRET="x")
    memory_service = MemoryService(journal_service._primary)
    pipeline = JournalExtractionPipeline(
        ai_provider=_ScriptedAIProvider(
            '[{"category":"goal","key":"run","value":{"freq":"daily"},"importance":7},'
            '{"category":"goal","key":"","value":{"x":1},"importance":7}]'
        ),
        memory_service=memory_service,
        journal_service=journal_service,
        settings=settings,
    )
    entry = await journal_service.get_or_create_today(profile_id)
    entry_id = uuid.UUID(str(entry["id"]))
    await journal_service.save_full(
        profile_id=profile_id, entry_id=entry_id, content="x", client_revision_id=None
    )
    stats = await pipeline.run_for(entry_id)
    assert stats.failed is False
    assert stats.memories_created == 1
    assert stats.memories_skipped_invalid == 1


async def test_run_for_skips_when_content_blank(
    journal_service: JournalService, profile_id: uuid.UUID
) -> None:
    settings = Settings(SUPABASE_JWT_SECRET="x", HUB_JWT_SECRET="x")
    memory_service = MemoryService(journal_service._primary)
    pipeline = JournalExtractionPipeline(
        ai_provider=_ScriptedAIProvider(""),
        memory_service=memory_service,
        journal_service=journal_service,
        settings=settings,
    )
    entry = await journal_service.get_or_create_today(profile_id)
    entry_id = uuid.UUID(str(entry["id"]))
    await journal_service.save_full(
        profile_id=profile_id, entry_id=entry_id, content="    ", client_revision_id=None
    )
    stats = await pipeline.run_for(entry_id)
    assert stats.failed is False
    row = await journal_service._primary.get(JournalService.TABLE, entry_id)
    assert row["extraction_status"] == "skipped"
