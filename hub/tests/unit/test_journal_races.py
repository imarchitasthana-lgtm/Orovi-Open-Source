"""Phase 5 production-audit regression tests.

Two genuine race conditions were identified by the launch-time
audit of the Phase 5 Journal feature. Both are pinned here so a
regression in the fix is observable in CI:

1. ``save_full`` was a check-then-act over ``_primary.get`` then
   ``_primary.update`` — two concurrent PUTs of the same
   ``revision_id`` both pass the in-app check, then both write the
   row with the same new revision, silently losing one side's
   content. Fixed by extending :class:`TableStore` with an
   optional atomic ``where`` filter that lands as an
   ``UPDATE ... WHERE ...`` at the SQL level.
2. ``get_or_create_today`` was a list-then-create path: two
   concurrent ``GET /today`` calls both saw the empty list and
   both reached ``_create``. The first call succeeded and the
   second crashed on the ``uq_journal_entries_profile_date``
   ``IntegrityError``. Fixed by catching the integrity error
   and re-running the lookup (the canonical row is already on
   disk at that point).

The third race (extraction debounce on rapid autosave) is a
documented cost-trade decision, not a correctness issue, and
is left as a known limitation rather than fixed here.
"""

from __future__ import annotations

import asyncio
import uuid

from orovi.application.journal.journal_service import (
    JournalService,
    StaleRevisionError,
)

# ---------------------------------------------------------------------------
# Race 1: save_full TOCTOU on revision_id
# ---------------------------------------------------------------------------


async def test_concurrent_save_full_with_same_revision_id_does_not_lose_data(
    journal_service: JournalService, profile_id: uuid.UUID
) -> None:
    """Two concurrent PUTs of the same revision_id both writing
    different content must NOT both succeed: the canonical row
    must end up with ONE of the two contents and the other must
    be raised as :class:`StaleRevisionError`.

    Pre-fix behaviour: both PUTs read revision=1, both pass the
    check, both commit revision=2 with their own content — the
    second silently overwrites the first.
    """

    today = await journal_service.get_or_create_today(profile_id)
    entry_id = uuid.UUID(str(today["id"]))

    async def _put(content: str) -> dict[str, object]:
        return await journal_service.save_full(
            profile_id=profile_id,
            entry_id=entry_id,
            content=content,
            client_revision_id=1,
        )

    results = await asyncio.gather(
        _put("content A"),
        _put("content B"),
        return_exceptions=True,
    )
    successes = [r for r in results if isinstance(r, dict)]
    failures = [r for r in results if isinstance(r, BaseException)]
    assert len(successes) == 1
    assert len(failures) == 1
    assert isinstance(failures[0], StaleRevisionError)

    # The canonical row holds the winner's content.
    final = await journal_service._primary.get(JournalService.TABLE, entry_id)
    assert final is not None
    assert final["content"] in {"content A", "content B"}
    assert final["revision_id"] == 2


# ---------------------------------------------------------------------------
# Race 2: get_or_create_today on concurrent first creation
# ---------------------------------------------------------------------------


async def test_concurrent_get_or_create_today_returns_same_row(
    journal_service: JournalService, profile_id: uuid.UUID
) -> None:
    """Two concurrent ``GET /today`` calls must both succeed and
    return the SAME entry_id. Pre-fix behaviour: both saw the
    empty list, both called ``_create``, the first committed
    and the second raised ``IntegrityError`` from the
    ``uq_journal_entries_profile_date`` constraint."""

    a, b = await asyncio.gather(
        journal_service.get_or_create_today(profile_id),
        journal_service.get_or_create_today(profile_id),
    )
    assert uuid.UUID(str(a["id"])) == uuid.UUID(str(b["id"]))
    assert a["revision_id"] == 1
    assert b["revision_id"] == 1
