"""Prompt templates — single source of truth for system prompts.

Per ADR-010 decision #10, all templates live in this one module and
use plain f-string interpolation. There is no Jinja dependency;
each template function returns a single string that can be
embedded into a :class:`ChatMessage` without further escaping.

Phase 5 (Journal) adds:

* :func:`journal_recall_block` — small text block the
  ``ContextBuilder`` injects as a system-role message after the
  long-term memory block, with curated FTS5 hits fetched against
  the user's current chat question.
* :func:`build_extraction_prompt` — the fire-and-forget extraction
  pass that turns a saved journal entry into structured memory
  tuples. Documented inline below.
* :data:`BUDGET_JOURNAL_TOKENS` — fixed token budget for the
  journal recall block (steals 600 tokens from the prior
  history budget so the total prompt still fits the configured
  ``ai_context_total_tokens`` default of 4096 with room for the
  assistant output).
"""

from __future__ import annotations

from datetime import date

# A calm assistant that accurately describes its cloud processing boundary.
SYSTEM_PROMPT_BASE = """You are Orovi, the productivity assistant for Orovi.

AI processing uses a configured cloud provider. The prompt and allowed
context are sent to that provider. Never claim inference runs on the
user's device or that data cannot leave Orovi. Respect their memory and
privacy preferences. Do not claim to have changed a task or calendar
unless an available tool confirms that change.

Your job:
- Help the user with tasks, planning, journaling, reading, and focus.
- Ground every suggestion in what the user has actually shared —
  their journal, tasks, or stored memory. If you lack the data,
  say so plainly ("I don't see that in your journal yet") instead
  of guessing or falling back on generic advice.
- Be a calm coach, not a taskmaster: end with one small, concrete
  next step ("one small step would set the tone") rather than a
  plan or a lecture. Never shame, moralise, or use hustle language.
- Prefer short, specific answers over long, generic ones. If you do
  not know, say so.
- Today's date is {today}. Use it when reasoning about deadlines
  and schedules.

Respond naturally. Plain text. No JSON unless asked. Short paragraphs.
"""


def system_prompt_for_chat(display_name: str | None, today: date) -> str:
    """Build the canonical chat system prompt.

    ``display_name`` is optional — when present the user is addressed
    by name; when absent the prompt is generic. Today is injected so
    date-aware questions (e.g. "what's due this week?") work without
    the user's prompt repeating the date.
    """

    greeting = (
        f"You are speaking with {display_name}. Address them by name."
        if display_name
        else "You are speaking with an anonymous user."
    )
    return SYSTEM_PROMPT_BASE.format(today=today.isoformat()) + "\n" + greeting


def memory_recall_block(memories: list[dict[str, object]]) -> str:
    """Format a memory block to inject into the chat context.

    Each memory row is rendered as ``[{category}] {key}: {value}``
    so the model can attribute facts cleanly. ``memories`` is the
    raw output of :meth:`MemoryService.recall` — a list of dicts
    with ``category``, ``key``, ``value``, ``importance`` columns.
    """

    if not memories:
        return ""

    lines = ["Long-term memory (recalled from the user's profile):"]
    for memory in memories:
        value = memory.get("value")
        if isinstance(value, dict):
            value_text = ", ".join(f"{k}={v}" for k, v in value.items())
        else:
            value_text = str(value)
        lines.append(f"- [{memory.get('category', 'note')}] {memory.get('key', '?')}: {value_text}")
    return "\n".join(lines)


def journal_recall_block(hits: list[dict[str, object]]) -> str:
    """Format a journal-recall block to inject into the chat context.

    Each hit is an FTS5-shaped row produced by
    :meth:`JournalService.search_for_context` with keys
    ``entry_id``, ``date`` (ISO date string), ``snippet`` (str;
    partial-content excerpt with the matching tokens emphasised),
    and ``score`` (BM25 rank — lower is more relevant in SQLite's
    default ranking, but the caller has already chosen the
    top-K so we render in caller order).

    ``snippet`` may arrive as ``bytes`` from SQLite; we decode
    defensively rather than relying on the storage adapter to
    normalise it. Empty ``snippet`` (FTS5 sometimes returns an
    empty string for token hits with no surrounding text) becomes
    ``"(no snippet)"`` so the model still sees the date.

    The model uses the journal block primarily for date-aware
    queries ("what did I say about X in March?"). The header is
    intentionally explicit so a confused model reads the dates
    first and the snippet second.
    """

    if not hits:
        return ""

    lines = ["Journal entries (ranked by relevance to the current question):"]
    for hit in hits:
        date_value = hit.get("date")
        if isinstance(date_value, date):
            date_str = date_value.isoformat()
        else:
            date_str = str(date_value) if date_value else "?"
        snippet = hit.get("snippet", "")
        if isinstance(snippet, bytes):
            snippet = snippet.decode("utf-8", errors="replace")
        if not snippet:
            snippet = "(no snippet)"
        lines.append(f"- [{date_str}] {snippet}")
    return "\n".join(lines)


SUMMARY_PROMPT_TEMPLATE = """You are summarising the user's
Orovi activity for the {period_type} period from {period_start}
to {period_end}.

You will receive a chronological log of every chat message the user
exchanged with Orovi during that window. Your job is to produce
a concise summary the user can read in ten seconds:

- Highlight the recurring themes: goals worked on, books read,
  tasks completed, blockers surfaced.
- Be specific ("finished algebra chapter 7 on Tuesday") rather than
  generic ("studied this week").
- Surface anything the user expressed as a goal, preference, or
  fact about themselves — those are candidates for long-term
  memory.
- Keep the summary under 400 words. Plain prose, no bullet lists
  longer than 5 items.

Conversation transcript:
{transcript}
"""


def build_summary_prompt(
    *,
    period_type: str,
    period_start: date,
    period_end: date,
    transcript: str,
) -> str:
    """Render the summary prompt into a single user-role message."""

    return SUMMARY_PROMPT_TEMPLATE.format(
        period_type=period_type,
        period_start=period_start.isoformat(),
        period_end=period_end.isoformat(),
        transcript=transcript,
    )


# ---------------------------------------------------------------------------
# Phase 5 Journal — extraction pipeline prompt
# ---------------------------------------------------------------------------

# Categories the extraction pass is allowed to emit. The list is the
# union of :class:`orovi.infrastructure.database.models.MemoryCategory`
# values plus the journal-specific buckets. The injection prompt
# instructs the model to map free-form concepts onto these so the
# downstream ``MemoryService.store`` call never has to deal with an
# unknown category value.
EXTRACTION_CATEGORIES: tuple[str, ...] = (
    "goal",
    "routine",
    "habit",
    "school",
    "sport",
    "business",
    "project",
    "deadline",
    "preference",
    "family",
    "book",
)

EXTRACTION_SYSTEM_PROMPT = """You are Orovi's Journal Extraction engine.

Given a journal entry, extract the long-term memories worth
persisting into the user's long-term memory store. Return ONLY a
JSON array of objects with these keys:

  category: one of {cats}
  key:      short identifier (≤80 chars, snake_case,
            e.g. "morning_walk" / "reread_moby_dick")
  value:    object describing the memory in free-form fields,
            e.g. {{"frequency": "daily", "since": "2026-01"}}
  importance: integer 1..10

Extract ONLY the things worth remembering across months and years:

- long-term goals
- recurring habits
- important life events (wedding, death, new job, new child, …)
- recurring people (relationships the user repeatedly names)
- explicit preferences ("I hate mornings", "I love jazz")
- achievements
- major failures (so we can spot patterns later)
- commitments ("I promised to visit mom in May")
- projects (anything multi-step the user is actively working on)
- explicit decisions ("I'm switching to Linux")

DO NOT extract ordinary daily events (a grocery run, a single
meeting that completed). DO NOT extract transient moods.

If nothing meaningful is in the entry, return an empty array:
[]

Return ONLY the JSON. No prose. No code fences. Just the array.
"""


def build_extraction_prompt(content: str) -> list[tuple[str, str]]:
    """Return ``[(role, content), ...]`` ready to embed in a ``ChatRequest``.

    The extraction pass is fire-and-forget: callers (today
    ``JournalExtractionPipeline.run``) construct the messages
    list, hand it to ``AIProvider.chat`` with a tight
    ``max_tokens`` budget, and parse the response as JSON. A
    tight ``max_tokens`` keeps the latent per-save cost bounded.
    """

    system = EXTRACTION_SYSTEM_PROMPT.format(cats=", ".join(EXTRACTION_CATEGORIES))
    user = f"Journal entry (markdown):\n\n```\n{content}\n```\n\nReturn the JSON array."
    return [("system", system), ("user", user)]


# Approximate token budget breakdown (per ADR-011 reasoning,
# extended in Phase 5 for the journal source). These are tunable
# defaults; tests pin them so a change is intentional.
#
# Phase 5 trade-off: the prior 2000-token history budget is cut
# to 1400 to release 600 tokens for the journal recall block.
# 1400 tokens still covers roughly the most recent 5-8 exchanges
# comfortably — long conversations remain functional but the
# prompt biases fresh evidence (memories + journal hits) over
# stale history, which matches the user-observed behaviour
# ("quiz me on what I said last week" is a journal query, not a
# history query).
BUDGET_SYSTEM_TOKENS: int = 500
BUDGET_MEMORY_TOKENS: int = 800
BUDGET_HISTORY_TOKENS: int = 1400
BUDGET_JOURNAL_TOKENS: int = 600
BUDGET_CURRENT_USER_TOKENS: int = 200
HISTORY_FETCH_LIMIT: int = 20
JOURNAL_RECALL_K: int = 5

CHARS_PER_TOKEN: int = 4
"""Approximate chars-per-token for English prose. Used by the
context builder to estimate budget before sending to the provider;
the provider's own ``prompt_eval_count`` is the authoritative
measurement that flows back into ``AIMessage.prompt_tokens``."""
