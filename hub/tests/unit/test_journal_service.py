"""Phase 5 JournalService unit tests.

Exercises the autosave ``revision_id`` contract and the FTS5 search
path with a real SQLite database. The shared ``journal_service``
and ``profile_id`` fixtures live in ``tests/unit/conftest.py``.
"""

from __future__ import annotations

import uuid
from datetime import UTC, date, datetime

import pytest

from orovi.application.journal.journal_service import (
    JournalService,
    StaleRevisionError,
)

# ---------------------------------------------------------------------------
# Today page
# ---------------------------------------------------------------------------


async def test_get_or_create_today_creates_when_missing(
    journal_service: JournalService, profile_id: uuid.UUID
) -> None:
    entry = await journal_service.get_or_create_today(profile_id)
    assert uuid.UUID(str(entry["profile_id"])) == profile_id
    assert entry["entry_date"] == datetime.now(UTC).date()
    assert entry["content"] == ""
    assert entry["revision_id"] == 1
    assert entry["extraction_status"] == "pending"


async def test_get_or_create_today_returns_existing_when_present(
    journal_service: JournalService, profile_id: uuid.UUID
) -> None:
    first = await journal_service.get_or_create_today(profile_id)
    second = await journal_service.get_or_create_today(profile_id)
    assert uuid.UUID(str(first["id"])) == uuid.UUID(str(second["id"]))


async def test_unique_constraint_enforces_one_per_day(
    journal_service: JournalService, profile_id: uuid.UUID
) -> None:
    """The unique constraint on ``(profile_id, entry_date)`` is the
    canonical invariant; the application layer respects it (the
    list-then-create path returns the existing row), but a direct
    INSERT that bypasses the service would fail at the DB layer.
    """

    today = datetime.now(UTC).date()
    first = await journal_service._create(profile_id, today, content="a")
    # The list-then-create path returns the FIRST row, not a new one.
    second = await journal_service.get_or_create_today(profile_id, today=today)
    assert uuid.UUID(str(first["id"])) == uuid.UUID(str(second["id"]))


# ---------------------------------------------------------------------------
# Autosave PUT (revision_id contract)
# ---------------------------------------------------------------------------


async def test_autosave_first_save_seeds_revision_1(
    journal_service: JournalService, profile_id: uuid.UUID
) -> None:
    today = await journal_service.get_or_create_today(profile_id)
    entry_id = uuid.UUID(str(today["id"]))
    saved = await journal_service.save_full(
        profile_id=profile_id,
        entry_id=entry_id,
        content="hello journal",
        client_revision_id=None,  # first save
    )
    assert saved["revision_id"] == 2  # cur (1) + 1
    assert saved["content"] == "hello journal"
    assert saved["extraction_status"] == "pending"


async def test_autosave_bumps_revision_on_each_put(
    journal_service: JournalService, profile_id: uuid.UUID
) -> None:
    today = await journal_service.get_or_create_today(profile_id)
    entry_id = uuid.UUID(str(today["id"]))
    s = await journal_service.save_full(
        profile_id=profile_id,
        entry_id=entry_id,
        content="first",
        client_revision_id=None,
    )
    assert s["revision_id"] == 2
    s = await journal_service.save_full(
        profile_id=profile_id,
        entry_id=entry_id,
        content="second",
        client_revision_id=s["revision_id"],
    )
    assert s["revision_id"] == 3
    s = await journal_service.save_full(
        profile_id=profile_id,
        entry_id=entry_id,
        content="third",
        client_revision_id=s["revision_id"],
    )
    assert s["revision_id"] == 4
    assert s["content"] == "third"


async def test_autosave_rejects_stale_revision(
    journal_service: JournalService, profile_id: uuid.UUID
) -> None:
    today = await journal_service.get_or_create_today(profile_id)
    entry_id = uuid.UUID(str(today["id"]))
    await journal_service.save_full(
        profile_id=profile_id,
        entry_id=entry_id,
        content="first",
        client_revision_id=None,
    )
    s = await journal_service.save_full(
        profile_id=profile_id,
        entry_id=entry_id,
        content="second",
        client_revision_id=None,
    )
    cur = s["revision_id"]
    with pytest.raises(StaleRevisionError) as exc_info:
        await journal_service.save_full(
            profile_id=profile_id,
            entry_id=entry_id,
            content="third",
            client_revision_id=cur - 1,
        )
    assert exc_info.value.current_revision_id == cur


async def test_autosave_rejects_future_revision(
    journal_service: JournalService, profile_id: uuid.UUID
) -> None:
    """A future revision is suspicious — same rejection as stale.
    Prevents a client from claiming state we don't have on record.
    """

    today = await journal_service.get_or_create_today(profile_id)
    entry_id = uuid.UUID(str(today["id"]))
    s = await journal_service.save_full(
        profile_id=profile_id,
        entry_id=entry_id,
        content="first",
        client_revision_id=None,
    )
    cur = s["revision_id"]
    with pytest.raises(StaleRevisionError):
        await journal_service.save_full(
            profile_id=profile_id,
            entry_id=entry_id,
            content="future",
            client_revision_id=cur + 5,
        )


async def test_autosave_rejects_mismatched_owner(journal_service: JournalService) -> None:
    """A PUT against an entry_id owned by another profile raises
    :class:`LookupError` so the route layer surfaces 404, NOT 200.
    """

    profile_a = uuid.UUID("11111111-1111-1111-1111-111111111111")
    profile_b = uuid.UUID("22222222-2222-2222-2222-222222222222")
    today = await journal_service.get_or_create_today(profile_a)
    entry_id = uuid.UUID(str(today["id"]))
    with pytest.raises(LookupError):
        await journal_service.save_full(
            profile_id=profile_b,
            entry_id=entry_id,
            content="x",
            client_revision_id=None,
        )


# ---------------------------------------------------------------------------
# FTS5 search
# ---------------------------------------------------------------------------


async def test_search_returns_empty_for_blank_query(
    journal_service: JournalService, profile_id: uuid.UUID
) -> None:
    await journal_service.get_or_create_today(profile_id)
    # _create with no entry_id collision because today exists already,
    # so we just exercise the blank-query path. The earlier
    # save_full reference with a fresh uuid was incorrect; today's
    # page is sufficient input.
    assert await journal_service.search(profile_id, query="") == []
    assert await journal_service.search(profile_id, query="   ") == []


async def test_search_finds_bm25_ranked_hits_with_snippet(
    journal_service: JournalService, profile_id: uuid.UUID
) -> None:
    """End-to-end: get_or_create_today + autosave on today + a
    back-dated entry + search returns BM25-scored snippets ordered
    by relevance.
    """

    e1 = await journal_service.get_or_create_today(profile_id)
    e1_id = uuid.UUID(str(e1["id"]))
    await journal_service.save_full(
        profile_id=profile_id,
        entry_id=e1_id,
        content="Started running again this morning. Five kilometers.",
        client_revision_id=None,
    )
    yesterday = date.fromordinal(datetime.now(UTC).date().toordinal() - 1)
    await journal_service._create(profile_id, yesterday, content="Read about meditation.")
    hits = await journal_service.search(profile_id, query="running", limit=10)
    assert len(hits) >= 1
    first = hits[0]
    assert first["entry_id"] == str(e1_id)
    assert "running" in first["snippet"].lower() or "running" in first["snippet"]


async def test_search_for_context_uses_smaller_k(
    journal_service: JournalService, profile_id: uuid.UUID
) -> None:
    """The chat-context helper returns the same shape as search but
    sized for prompt injection."""

    hits = await journal_service.search_for_context(profile_id, query="anything", k=3)
    assert isinstance(hits, list)
    assert len(hits) <= 3


async def test_search_filters_by_tags_when_supplied(
    journal_service: JournalService, profile_id: uuid.UUID
) -> None:
    e1 = await journal_service.get_or_create_today(profile_id)
    e1_id = uuid.UUID(str(e1["id"]))
    await journal_service.save_full(
        profile_id=profile_id,
        entry_id=e1_id,
        content="Bought groceries today.",
        client_revision_id=None,
        tags=["shopping"],
    )
    yesterday = date.fromordinal(datetime.now(UTC).date().toordinal() - 1)
    await journal_service._create(
        profile_id,
        yesterday,
        content="Read about meditation.",
        tags=["reading"],
    )
    only_shopping = await journal_service.search(profile_id, query="groceries", tags=["shopping"])
    assert len(only_shopping) >= 1
    assert all(isinstance(h.get("tags"), list) and "shopping" in h["tags"] for h in only_shopping)


# ---------------------------------------------------------------------------
# Calendar + recent
# ---------------------------------------------------------------------------


async def test_calendar_for_month_returns_only_dates_in_window(
    journal_service: JournalService, profile_id: uuid.UUID
) -> None:
    today = datetime.now(UTC).date()
    await journal_service.get_or_create_today(profile_id)

    # Compute the actual previous calendar month relative to today
    # (with the January → December-of-last-year edge case). The
    # original test used ``today.replace(day=1)`` which produced
    # the FIRST day of the CURRENT month — that broke the assertion
    # because a Feb 1 entry was being looked up in March's
    # calendar window.
    if today.month == 1:
        prev_year, prev_month_num = today.year - 1, 12
    else:
        prev_year, prev_month_num = today.year, today.month - 1
    prev_first = date(prev_year, prev_month_num, 1)

    await journal_service._create(profile_id, prev_first, content="first of last month")
    days = await journal_service.calendar_for_month(
        profile_id, year=prev_year, month=prev_month_num
    )
    assert any(d["date"] == prev_first.isoformat() for d in days)
    for d in days:
        d_year, d_month, _ = d["date"].split("-")
        assert int(d_year) == prev_year
        assert int(d_month) == prev_month_num


async def test_calendar_rejects_invalid_month(
    journal_service: JournalService, profile_id: uuid.UUID
) -> None:
    with pytest.raises(ValueError):
        await journal_service.calendar_for_month(profile_id, year=2026, month=13)
    with pytest.raises(ValueError):
        await journal_service.calendar_for_month(profile_id, year=2026, month=0)


async def test_list_recent_orders_by_date_desc(
    journal_service: JournalService, profile_id: uuid.UUID
) -> None:
    today = datetime.now(UTC).date()
    base = await journal_service.get_or_create_today(profile_id)
    base_id = uuid.UUID(str(base["id"]))
    await journal_service.save_full(
        profile_id=profile_id,
        entry_id=base_id,
        content="today",
        client_revision_id=None,
    )
    for offset in (1, 3):
        d = date.fromordinal(today.toordinal() - offset)
        await journal_service._create(profile_id, d, content=f"day minus {offset}")
    rows = await journal_service.list_recent(profile_id, limit=10)
    dates = [str(r["entry_date"]) for r in rows]
    assert dates == sorted(dates, reverse=True)
