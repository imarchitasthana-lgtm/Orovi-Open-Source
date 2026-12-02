"""Journal DTOs (Phase 5).

The frontend sees exactly these shapes via the standard envelope:

* :class:`JournalEntryOut` — single day returned by ``GET /today``
  or ``PUT /{entry_id}``.
* :class:`JournalSaveIn` — ``PUT /{entry_id}`` body. ``revision_id``
  is required to be either the canonical current value or one
  higher; lesser values produce HTTP 409 with
  ``current_revision_id`` in the failure envelope's ``details``.
  ``None`` is reserved for "first-ever save" against the today's
  page creation endpoint.
* :class:`SavedJournalOut` — wraps a :class:`JournalEntryOut` for
  the post-PUT response.
* :class:`JournalCalendarEntry` / :class:`JournalCalendarMonthOut`
  — calendar grid data.
* :class:`JournalSearchHitOut` / :class:`JournalSearchOut` — FTS5
  hits, ``score`` is BM25 (lower is more relevant).
"""

from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Any

from pydantic import BaseModel, Field


class JournalEntryOut(BaseModel):
    id: uuid.UUID
    profile_id: uuid.UUID
    entry_date: date
    content: str
    content_format: str = "markdown"
    revision_id: int
    tags: list[str] | None = None
    # ``entry_metadata`` mirrors the SQL column name. We do NOT
    # call this field ``metadata`` on the wire because the API
    # spec uses ``metadata`` for response envelope framing and a
    # collision would be confusing.
    entry_metadata: dict[str, Any] | None = None
    extraction_status: str = "pending"
    extraction_run_at: datetime | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None


class JournalSaveIn(BaseModel):
    """``PUT /api/v1/journal/{entry_id}`` payload.

    ``revision_id`` is the optimistic-concurrency token: the
    client MUST set it to the value it received from the most
    recent successful GET/PUT. The server rejects lesser values
    with HTTP 409 so the client does not silently overwrite the
    canonical row.
    """

    content: str = Field(..., min_length=0, max_length=200_000)
    revision_id: int | None = Field(default=None, ge=0)
    content_format: str | None = Field(default=None, pattern=r"^(markdown|blocks)$")
    tags: list[str] | None = None
    entry_metadata: dict[str, Any] | None = None


class SavedJournalOut(BaseModel):
    entry: JournalEntryOut


class JournalCalendarEntry(BaseModel):
    date: date
    entry_id: uuid.UUID


class JournalCalendarMonthOut(BaseModel):
    year: int
    month: int
    days: list[JournalCalendarEntry]


class JournalSearchHitOut(BaseModel):
    entry_id: uuid.UUID
    date: date
    snippet: str
    score: float
    tags: list[str] | None = None
    entry_metadata: dict[str, Any] | None = None


class JournalSearchOut(BaseModel):
    query: str
    hits: list[JournalSearchHitOut]


class JournalStaleRevisionDetail(BaseModel):
    """Return shape for HTTP 409 on stale revisions."""

    current_revision_id: int
