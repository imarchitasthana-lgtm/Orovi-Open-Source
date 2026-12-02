"""Journal FastAPI routes — /api/v1/journal/*.

Public surface (Phase 5 brief):

* ``GET ``/api/v1/journal/today`` — return (or auto-create) the
  caller's entry for today. Response shape is
  :class:`JournalEntryOut`.
* ``PUT ``/api/v1/journal/{entry_id}`` — autosave PUT. Body is
  :class:`JournalSaveIn`. Returns the persisted
  :class:`JournalEntryOut` wrapped in :class:`SavedJournalOut`.
  Stale ``revision_id`` returns HTTP 409 with
  ``current_revision_id`` in the failure envelope's ``details``.
* ``GET ``/api/v1/journal/search?q=...`` — FTS5 BM25-ranked search
  across the caller's entries. Returns
  :class:`JournalSearchOut`.
* ``GET ``/api/v1/journal/calendar?year=...&month=...`` — calendar
  grid for the month; only dates with an entry are returned.
* ``GET ``/api/v1/journal/recent?limit=...`` — most recent entries
  for navigation strip + page numbers.

Authentication: every route uses ``get_current_principal`` so
either Supabase user JWT or hub device JWT is accepted.
"""

from __future__ import annotations

import uuid
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status

from orovi.application.dto.journal_dto import (
    JournalCalendarEntry,
    JournalCalendarMonthOut,
    JournalEntryOut,
    JournalSaveIn,
    JournalSearchHitOut,
    JournalSearchOut,
    JournalStaleRevisionDetail,
    SavedJournalOut,
)
from orovi.application.journal.journal_service import (
    JournalService,
    StaleRevisionError,
)
from orovi.application.security.principal import Principal
from orovi.presentation.api.dependencies import get_current_principal
from orovi.presentation.api.responses import ok

router = APIRouter(prefix="/journal", tags=["journal"])


def _serialize_entry(row: dict[str, Any]) -> JournalEntryOut:
    tags = row.get("tags")
    metadata = row.get("entry_metadata")
    return JournalEntryOut(
        id=uuid.UUID(str(row["id"])),
        profile_id=uuid.UUID(str(row["profile_id"])),
        entry_date=row["entry_date"],
        content=str(row.get("content") or ""),
        content_format=str(row.get("content_format") or "markdown"),
        revision_id=int(row.get("revision_id") or 1),
        tags=tags if isinstance(tags, list) else None,
        entry_metadata=metadata if isinstance(metadata, dict) else None,
        extraction_status=str(row.get("extraction_status") or "pending"),
        extraction_run_at=row.get("extraction_run_at"),
        created_at=row.get("created_at"),
        updated_at=row.get("updated_at"),
    )


@router.get("/today")
async def get_or_create_today(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
) -> dict[str, Any]:
    container = request.app.state.container
    journal: JournalService = container.journal_service
    entry = await journal.get_or_create_today(current_principal.profile_id)
    return ok(_serialize_entry(entry).model_dump(mode="json"))


@router.put("/{entry_id}")
async def autosave_put(
    entry_id: uuid.UUID,
    body: JournalSaveIn,
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
) -> dict[str, Any]:
    container = request.app.state.container
    journal: JournalService = container.journal_service
    try:
        saved = await journal.save_full(
            profile_id=current_principal.profile_id,
            entry_id=entry_id,
            content=body.content,
            client_revision_id=body.revision_id,
            content_format=body.content_format,
            tags=body.tags,
            entry_metadata=body.entry_metadata,
        )
    except StaleRevisionError as exc:
        detail = JournalStaleRevisionDetail(
            current_revision_id=exc.current_revision_id
        ).model_dump()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "code": "journal_revision_conflict",
                "message": "Journal revision is stale; reload the entry and retry.",
                "details": detail,
            },
        ) from exc
    except LookupError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={
                "code": "journal_entry_not_found",
                "message": "The journal entry does not exist or does not belong to the caller.",
            },
        ) from exc

    # Autosave persists the journal only. AI requests must be user-initiated;
    # saving words must not send them to another provider or bill a personal key.

    payload = SavedJournalOut(entry=_serialize_entry(saved))
    return ok(payload.model_dump(mode="json"))


@router.get("/search")
async def search_journal(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
    q: Annotated[str, Query(min_length=1, max_length=512)],
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    tag: Annotated[list[str] | None, Query()] = None,
) -> dict[str, Any]:
    container = request.app.state.container
    journal: JournalService = container.journal_service
    hits = await journal.search(current_principal.profile_id, query=q, limit=limit, tags=tag)
    out = JournalSearchOut(
        query=q,
        hits=[
            JournalSearchHitOut(
                entry_id=uuid.UUID(str(h["entry_id"])),
                date=h["date"],
                snippet=h["snippet"] or "",
                score=float(h.get("score") or 0.0),
                tags=h.get("tags") if isinstance(h.get("tags"), list) else None,
                entry_metadata=h.get("entry_metadata")
                if isinstance(h.get("entry_metadata"), dict)
                else None,
            )
            for h in hits
        ],
    )
    return ok(out.model_dump(mode="json"))


@router.get("/calendar")
async def calendar_for_month(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
    year: Annotated[int, Query(ge=1970, le=2100)],
    month: Annotated[int, Query(ge=1, le=12)],
) -> dict[str, Any]:
    container = request.app.state.container
    journal: JournalService = container.journal_service
    days = await journal.calendar_for_month(current_principal.profile_id, year=year, month=month)
    out = JournalCalendarMonthOut(
        year=year,
        month=month,
        days=[
            JournalCalendarEntry(date=d["date"], entry_id=uuid.UUID(d["entry_id"])) for d in days
        ],
    )
    return ok(out.model_dump(mode="json"))


@router.get("/recent")
async def list_recent(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
    limit: Annotated[int, Query(ge=1, le=200)] = 30,
) -> dict[str, Any]:
    container = request.app.state.container
    journal: JournalService = container.journal_service
    rows = await journal.list_recent(current_principal.profile_id, limit=limit)
    return ok([_serialize_entry(r).model_dump(mode="json") for r in rows])


@router.get("/{entry_id}")
async def get_entry(
    entry_id: uuid.UUID,
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
) -> dict[str, Any]:
    """Fetch a single entry by id (deep-link target for search).

    Declared last so the static ``/today``, ``/search``, ``/calendar``
    and ``/recent`` routes match first; the dynamic segment only
    captures UUID-shaped ids.
    """

    container = request.app.state.container
    journal: JournalService = container.journal_service
    row = await journal.get_entry(current_principal.profile_id, entry_id)
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={
                "code": "journal_entry_not_found",
                "message": "The journal entry does not exist or does not belong to the caller.",
            },
        )
    return ok(_serialize_entry(row).model_dump(mode="json"))
