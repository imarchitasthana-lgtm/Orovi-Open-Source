"""JournalExtractionPipeline — fire-and-forget memory extraction.

Per the Phase 5 brief, the Journal is **not** stored as long-term
memory wholesale. Instead the pipeline extracts only meaningful
memory tuples (long-term goals, recurring habits, recurring
people, important life events, projects, decisions, preferences,
achievements, major failures, commitments) and persists them via
the existing :class:`MemoryService.store` contract. The journal
remains searchable independently via the FTS5 index.

Failure semantics:

* Provider unavailable → log + ``extraction_status='failed'``.
  Never propagates. The autosave PUT response was already 200.
* JSON parse error from the model → log + ``extraction_status='failed'``.
  Tolerant parse (handles code fences, surrounding prose) but a
  malformed payload is treated as ``failed``, not a crash.
* Per-tuple invalid (category outside the allowed set, bad
  importance, missing key, non-scalar value) → log + drop. We do
  NOT abort the whole pass on a bad tuple; remaining tuples are
  still attempted.

Topology:

The caller (the route layer OR a background scheduler in a future
slice) calls ``schedule_for(entry_id)`` which returns immediately.
The actual extraction fires via ``asyncio.create_task`` and the
task is tracked in ``_inflight`` so a service-shutdown hook can
await any in-flight extracts. Today the hook is unused; future
Slice can wire it.
"""

from __future__ import annotations

import asyncio
import json
import re
import uuid
from dataclasses import dataclass
from typing import Any

from orovi.application.ai.memory_service import MemoryService
from orovi.application.ai.prompts import (
    EXTRACTION_CATEGORIES,
    build_extraction_prompt,
)
from orovi.application.journal.journal_service import (
    JournalService,
)
from orovi.config import Settings, get_logger
from orovi.infrastructure.ai.ai_provider import AIProvider
from orovi.infrastructure.ai.ai_types import (
    ChatMessage,
    ChatRequest,
)

logger = get_logger(__name__)


# Mapping from journal-extraction concepts (per the user spec)
# onto the existing :class:`MemoryCategory` enum values. A tuple's
# ``category`` field is rewritten through this map so we only
# store values ``MemoryService.store`` accepts. Concepts not in
# the map default to ``"note"`` which is NOT in
# ``EXTRACTION_CATEGORIES`` so the tuple is dropped (logged).
CONCEPT_TO_CATEGORY: dict[str, str] = {
    "long_term_goal": "goal",
    "goal": "goal",
    "flexible_routine": "routine",
    "routine": "routine",
    "recurring_habit": "habit",
    "habit": "habit",
    "important_life_event": "family",
    "life_event": "family",
    "recurring_person": "family",
    "person": "family",
    "preference": "preference",
    "achievement": "goal",
    "major_failure": "goal",
    "failure": "goal",
    "commitment": "deadline",
    "project": "project",
    "decision": "preference",
}

CATEGORY_TO_IMPORTANCE: dict[str, int] = {
    "goal": 8,
    "routine": 6,
    "habit": 6,
    "school": 5,
    "sport": 4,
    "business": 6,
    "project": 7,
    "deadline": 8,
    "preference": 5,
    "family": 6,
    "book": 4,
}


@dataclass(frozen=True)
class ExtractionStats:
    """Outcome of one extraction pass — surfaced for ops/audit.

    ``entries_seen``: always 1 today (per-call is per-entry). Future
    Slice can call this for batched ranges.
    ``memories_created``: count of tuples that round-tripped into
    ``MemoryService.store``.
    ``memories_skipped_invalid``: tuples that parsed but failed
    validation, plus tuples whose memory-store call raised.
    ``failed``: True iff the entire pass crashed (provider, JSON
    parse, missing entry).
    """

    entries_seen: int
    memories_created: int
    memories_skipped_invalid: int
    failed: bool = False
    error: str | None = None


class JournalExtractionPipeline:
    """Fire-and-forget extraction caller.

    Wire order:

    1. The autosave route handler returns the 200 with the saved
       entry.
    2. **Before** the response is sent, the route schedules the
       pipeline via ``schedule_for(entry_id)``. The schedule pins
       the task in ``_inflight`` so it cannot be garbage-collected
       mid-extraction.
    3. The task reads back the saved entry, builds the extraction
       prompt, calls ``AIProvider.chat`` with a tight
       ``max_tokens`` budget, parses the response, validates each
       tuple, and persists only the surviving ones through
       ``MemoryService.store``.
    4. The task marks ``extraction_status='completed'`` (or
       ``'failed'``) on the entry — this is the only audit signal
       left in the database.

    The whole pass uses a tight provider budget (max_tokens=512)
    so the per-save cost stays bounded under the typical 200-300
    ms autosave cadence.
    """

    # Generous wall-clock budget: extraction is fire-and-forget (the
    # autosave PUT already returned) and llama-class models on modest
    # hardware can take well over a minute to emit the full budget.
    EXTRACTION_TIMEOUT_SECONDS = 120.0
    EXTRACTION_MAX_TOKENS = 512
    EXTRACTION_TEMPERATURE = 0.2

    def __init__(
        self,
        *,
        ai_provider: AIProvider,
        memory_service: MemoryService,
        journal_service: JournalService,
        settings: Settings,
    ) -> None:
        self._ai = ai_provider
        self._memory = memory_service
        self._journal = journal_service
        self._settings = settings
        self._inflight: set[asyncio.Task[ExtractionStats]] = set()

    # ------------------------------------------------------------------
    # External API
    # ------------------------------------------------------------------

    def schedule_for(self, entry_id: uuid.UUID) -> asyncio.Task[ExtractionStats] | None:
        """Schedule an extraction pass, return the running task.

        Returns ``None`` when ``ai_disabled`` so callers (the route
        layer) can skip scheduling without an explicit conditional.

        The task is pinned in ``self._inflight`` until it completes
        so an event-loop cycle does not garbage-collect it. A
        future Slice can replace the set with a graceful-shutdown
        gate that awaits in-flight tasks before process exit.
        """

        if self._settings.ai_disabled:
            return None
        task = asyncio.create_task(self.run_for(entry_id))
        self._inflight.add(task)
        task.add_done_callback(self._inflight.discard)
        return task

    async def run_for(self, entry_id: uuid.UUID) -> ExtractionStats:
        """Public entry point used by tests too. Runs the full
        extraction pass for ``entry_id`` and returns stats.

        Failures never raise; the worst case is an
        :class:`ExtractionStats` with ``failed=True`` plus the
        ``error`` string.
        """

        try:
            return await asyncio.wait_for(
                self._run_inner(entry_id),
                timeout=self.EXTRACTION_TIMEOUT_SECONDS,
            )
        except TimeoutError:
            logger.warning("journal_extraction_timeout", entry_id=str(entry_id))
            await self._safe_mark_status(entry_id, "failed")
            return ExtractionStats(1, 0, 0, failed=True, error="timeout")
        except Exception as exc:  # noqa: BLE001 — boundary-safe orovi
            logger.exception("journal_extraction_crashed", entry_id=str(entry_id), error=str(exc))
            await self._safe_mark_status(entry_id, "failed")
            return ExtractionStats(1, 0, 0, failed=True, error=str(exc))

    # ------------------------------------------------------------------
    # Internal
    # ------------------------------------------------------------------

    async def _safe_mark_status(self, entry_id: uuid.UUID, status: str) -> None:
        """Best-effort status flip; never raises into the caller's
        exception path."""

        try:
            await self._journal.mark_extraction_status(entry_id, status=status)
        except Exception as exc:  # noqa: BLE001 — best-effort
            logger.warning(
                "journal_extraction_mark_status_failed",
                entry_id=str(entry_id),
                error=str(exc),
            )

    async def _run_inner(self, entry_id: uuid.UUID) -> ExtractionStats:
        entry = await self._journal._primary.get(JournalService.TABLE, entry_id)
        if entry is None:
            return ExtractionStats(0, 0, 0, failed=True, error="entry_missing")
        profile_id = uuid.UUID(str(entry["profile_id"]))
        from orovi.application.services.preference_service import PreferenceService

        if not await PreferenceService(self._journal._primary).journal_ai_allowed(profile_id):
            await self._safe_mark_status(entry_id, "skipped")
            return ExtractionStats(1, 0, 0)
        content = str(entry.get("content") or "")
        if not content.strip():
            await self._safe_mark_status(entry_id, "skipped")
            return ExtractionStats(1, 0, 0)

        messages = build_extraction_prompt(content)
        chat_messages = [ChatMessage(role=r, content=c) for r, c in messages]
        try:
            response = await self._ai.chat(
                ChatRequest(
                    messages=chat_messages,
                    model="",
                    temperature=self.EXTRACTION_TEMPERATURE,
                    max_tokens=self.EXTRACTION_MAX_TOKENS,
                )
            )
        except Exception as exc:  # noqa: BLE001 — provider / network gate
            logger.warning(
                "journal_extraction_provider_failed",
                entry_id=str(entry_id),
                error=str(exc),
            )
            await self._safe_mark_status(entry_id, "failed")
            return ExtractionStats(1, 0, 0, failed=True, error=str(exc))

        raw = response.message.content.strip()
        tuples = _parse_extraction_response(raw)
        if tuples is None:
            await self._safe_mark_status(entry_id, "failed")
            return ExtractionStats(1, 0, 0, failed=True, error="json_parse_failed")

        created = 0
        skipped = 0
        for tup in tuples:
            if not _validate_tuple(tup):
                skipped += 1
                continue
            category = _resolve_category(tup.get("category"))
            if category is None:
                skipped += 1
                continue
            importance = _resolve_importance(category, tup.get("importance"))
            try:
                await self._memory.store(
                    profile_id,
                    category=category,
                    key=str(tup["key"]).strip(),
                    value=tup["value"],
                    importance=importance,
                )
                created += 1
            except Exception as exc:  # noqa: BLE001 — best-effort
                logger.warning(
                    "journal_extraction_memory_store_failed",
                    entry_id=str(entry_id),
                    error=str(exc),
                )
                skipped += 1
        await self._safe_mark_status(entry_id, "completed" if created or skipped else "skipped")
        return ExtractionStats(1, created, skipped, failed=False)

    async def gather_pending(self) -> list[ExtractionStats]:
        """Await every in-flight task; used by graceful-shutdown
        hooks (future Slice) and by tests asserting final stats.
        """

        if not self._inflight:
            return []
        tasks = list(self._inflight)
        return list(await asyncio.gather(*tasks, return_exceptions=False))


# ---------------------------------------------------------------------------
# Response parsing + per-tuple validation (module-private, tested directly)
# ---------------------------------------------------------------------------

_FENCE_RE = re.compile(r"^\s*```(?:json)?\s*|\s*```\s*$", re.MULTILINE)


def _parse_extraction_response(raw: str) -> list[dict[str, Any]] | None:
    """Parse the model's response into a list of memory tuples.

    Returns ``None`` if the response cannot be parsed at all (the
    caller treats ``None`` as a hard fail). Tolerates:

    * Leading / trailing ```json fences.
    * Surrounding explanatory prose before the first ``[``.
    * Newline-delimited JSON arrays with mixed types (best effort).
    """

    s = raw.strip()
    # Strip ```json ... ``` fences if present
    s = _FENCE_RE.sub("", s).strip()
    # Try direct parse first
    try:
        parsed = json.loads(s)
        if isinstance(parsed, list):
            return [x for x in parsed if isinstance(x, dict)]
        if isinstance(parsed, dict):
            return [parsed]
    except json.JSONDecodeError:
        pass
    # Otherwise: find the first '[' and the last ']'
    start = s.find("[")
    end = s.rfind("]")
    if start < 0 or end <= start:
        return None
    try:
        parsed = json.loads(s[start : end + 1])
    except json.JSONDecodeError:
        return None
    if isinstance(parsed, list):
        return [x for x in parsed if isinstance(x, dict)]
    return None


def _validate_tuple(tup: dict[str, Any]) -> bool:
    category = tup.get("category")
    key = tup.get("key")
    importance = tup.get("importance")
    if not isinstance(category, str) or not category:
        return False
    if not isinstance(key, str) or not key.strip():
        return False
    if not isinstance(importance, int):
        return False
    if importance < 1 or importance > 10:
        return False
    # value may be dict, str, int, float, or list — match
    # MemoryService.store's accepted shape.
    return isinstance(tup.get("value"), (dict, str, int, float, list))


def _resolve_category(raw: object) -> str | None:
    if not isinstance(raw, str):
        return None
    mapped = CONCEPT_TO_CATEGORY.get(raw, raw)
    if mapped not in EXTRACTION_CATEGORIES:
        return None
    return mapped


def _resolve_importance(category: str, raw: object) -> int:
    if isinstance(raw, int) and 1 <= raw <= 10:
        return raw
    return CATEGORY_TO_IMPORTANCE.get(category, 5)
