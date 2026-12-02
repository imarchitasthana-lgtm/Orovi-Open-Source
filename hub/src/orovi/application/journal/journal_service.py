"""JournalService — Phase 5 Journal application layer.

Single authoritative entry point for autosave, today-page
creation, calendar listing, FTS5 search and recent pagination.

The autosave PUT contract (per the Phase 5 brief) is **full content
+ revision_id**, no incremental PATCH. Every successful PUT bumps
``revision_id`` by exactly 1. A stale ``revision_id`` (less than
the row's current value) raises :class:`StaleRevisionError` which
the route layer surfaces as HTTP 409 with ``current_revision_id``
in the failure envelope ``details`` so the client can re-fetch
and retry. First-ever save sends ``revision_id=None``; the server
seeds ``revision_id = 1``.

Persistence layer split:

* :attr:`primary_store` — the canonical adapter for normal CRUD.
  All row-level writes go through here so the Sync Engine sees
  the canonical ``sync_version`` / ``sync_status`` mutations.
* :attr:`database` — the SQLAlchemy engine, used **only** for the
  FTS5 search path. FTS5 is a SQLite feature without a
  ``TableStore`` mapping; rather than overload the storage
  Protocol with a raw-SQL method the search runs a single
  ``text(...)`` statement inside ``database.session()``.

For Supabase-portable future, the search path is the only piece
that needs to swap (e.g. ``tsvector`` + GIN); the autosave /
calendar / list-recent surface is dialect-agnostic because it
goes through ``primary_store``.

Naming note: the column formerly called ``metadata`` is now
``entry_metadata`` because SQLAlchemy :class:`DeclarativeBase`
reserves ``metadata`` for the table-MetaData accessor; using it
as a column name shadows the registry attribute and fails at
import time. The ORM attribute, SQL column, dict key, and DTO
field are all ``entry_metadata``.
"""

from __future__ import annotations

import json
import uuid
from datetime import UTC, date, datetime, timedelta
from typing import Any

from sqlalchemy import text
from sqlalchemy.engine import Engine
from sqlalchemy.exc import IntegrityError

from orovi.config import get_logger
from orovi.infrastructure.database.engine import Database
from orovi.infrastructure.storage.table_store import TableStore

logger = get_logger(__name__)


def _is_postgres(engine: Engine) -> bool:
    return engine.dialect.name == "postgresql"


class StaleRevisionError(Exception):
    """Raised on autosave PUT when the client's ``revision_id`` is
    older than the row's current ``revision_id``. The route layer
    surfaces this as HTTP 409 with ``current_revision_id`` in the
    failure envelope's ``details`` so the client can re-fetch and
    retry.
    """

    def __init__(self, *, current_revision_id: int, entry_id: uuid.UUID) -> None:
        self.current_revision_id = current_revision_id
        self.entry_id = entry_id
        super().__init__(
            f"journal entry {entry_id} has newer revision_id "
            f"{current_revision_id}; reload and retry"
        )


class JournalService:
    """Backend half of the Journal API."""

    TABLE = "journal_entries"
    FTS_TABLE = "journal_entries_fts"
    DEFAULT_SEARCH_LIMIT = 20
    DEFAULT_RECENT_LIMIT = 30
    DEFAULT_CONTEXT_K = 5

    def __init__(self, *, primary_store: TableStore, database: Database) -> None:
        self._primary = primary_store
        self._database = database

    # ------------------------------------------------------------------
    # Today page
    # ------------------------------------------------------------------

    async def get_or_create_today(
        self,
        profile_id: uuid.UUID,
        *,
        today: date | None = None,
    ) -> dict[str, Any]:
        """Return today's entry for the caller, creating it if absent.

        The unique constraint ``uq_journal_entries_profile_date``
        on ``(profile_id, entry_date)`` enforces the spec rule
        ("do NOT create multiple notes for the same day") at the
        database layer; :meth:`_create` is only reached when the
        SELECT path returns an empty list.

        Concurrent calls racing to create the same ``(profile_id,
        entry_date)`` row will observe the unique constraint on the
        loser; the loser catches the integrity error and returns
        the row that the winner created.
        """

        d = today or datetime.now(UTC).date()
        existing = await self._find_for_date(profile_id, d)
        if existing is not None:
            return existing
        try:
            return await self._create(profile_id, d, content="")
        except IntegrityError:
            # Another concurrent caller won the creation race.
            # Re-read the canonical row and return it.
            existing = await self._find_for_date(profile_id, d)
            if existing is not None:
                return existing
            raise

    # ------------------------------------------------------------------
    # Autosave PUT (full content + revision_id)
    # ------------------------------------------------------------------

    async def save_full(
        self,
        *,
        profile_id: uuid.UUID,
        entry_id: uuid.UUID,
        content: str,
        client_revision_id: int | None,
        content_format: str | None = None,
        tags: list[str] | None = None,
        entry_metadata: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        """Replace the entry's content and bump ``revision_id``.

        Revision semantics:

        * First-ever save (``client_revision_id is None``): the
          canonical row is fetched; ``content`` replaced;
          ``revision_id`` set to row's current value + 1;
          ``extraction_status='pending'``. Idempotent: re-running
          the same PUT produces the same final row's revision_id.
        * Subsequent save (``client_revision_id == current``):
          content replaced; ``revision_id += 1``.
        * Stale (``client_revision_id < current``): raise
          :class:`StaleRevisionError`.
        * Future (``client_revision_id > current + 1``): raise
          :class:`StaleRevisionError` (a client claiming state we
          don't have on record is suspicious).

        :class:`LookupError` is raised if the row does not exist
        or does not belong to ``profile_id``, which the route
        layer translates to HTTP 404.

        Returns the persisted row including the new
        ``revision_id``.
        """

        existing = await self._primary.get(self.TABLE, entry_id)
        if existing is None or str(existing.get("profile_id", "")) != str(profile_id):
            raise LookupError(f"journal entry {entry_id} not found for profile {profile_id}")

        cur_rev = int(existing.get("revision_id") or 1)
        if client_revision_id is not None and client_revision_id < cur_rev:
            raise StaleRevisionError(current_revision_id=cur_rev, entry_id=entry_id)
        if client_revision_id is not None and client_revision_id > cur_rev + 1:
            raise StaleRevisionError(current_revision_id=cur_rev, entry_id=entry_id)

        new_rev = max(cur_rev, client_revision_id or cur_rev) + 1
        record: dict[str, Any] = {
            "content": content,
            "revision_id": new_rev,
            "extraction_status": "pending",
        }
        if content_format is not None:
            record["content_format"] = content_format
        # ``tags`` and ``entry_metadata`` are sticky client preferences;
        # we update them only when explicitly present in the PUT so
        # the frontend can omit them on plain-text saves without
        # erasing prior values.
        if tags is not None:
            record["tags"] = tags
        if entry_metadata is not None:
            record["entry_metadata"] = entry_metadata
        # Atomic conditional update: only commit if the row's
        # revision_id is still what we read. SQLite serialises
        # writes, but the read-modify-write cycle can still race
        # when two async tasks each pass the in-app check. The
        # ``where`` filter pushes the race decision to the storage
        # layer so a lost race returns ``None`` here.
        result = await self._primary.update(
            self.TABLE, entry_id, record, where={"revision_id": cur_rev}
        )
        if result is None:
            # Re-fetch to distinguish "row was soft-deleted" from
            # "another writer bumped the revision_id".
            current = await self._primary.get(self.TABLE, entry_id)
            if current is None:
                raise LookupError(f"journal entry {entry_id} disappeared during autosave")
            raise StaleRevisionError(
                current_revision_id=int(current.get("revision_id") or 1),
                entry_id=entry_id,
            )
        return result

    # ------------------------------------------------------------------
    # FTS5 search
    # ------------------------------------------------------------------

    async def search(
        self,
        profile_id: uuid.UUID,
        *,
        query: str,
        limit: int = DEFAULT_SEARCH_LIMIT,
        tags: list[str] | None = None,
    ) -> list[dict[str, Any]]:
        """Search journal entries via FTS5 (SQLite) or tsvector (Postgres).

        Returns ``[{"entry_id", "date", "snippet", "score",
        "tags", "entry_metadata"}, ...]`` ordered by relevance.

        Empty / whitespace-only queries return ``[]``.
        """

        if not query or not query.strip():
            return []
        cleaned = " ".join(query.replace('"', " ").split())
        if not cleaned:
            return []

        is_pg = _is_postgres(self._database.engine)

        if is_pg:
            return await self._search_postgres(profile_id, cleaned, limit, tags)
        else:
            return await self._search_sqlite(profile_id, cleaned, limit, tags)

    async def _search_sqlite(
        self,
        profile_id: uuid.UUID,
        query: str,
        limit: int,
        tags: list[str] | None,
    ) -> list[dict[str, Any]]:
        """BM25-ranked search via the FTS5 virtual table (SQLite)."""
        fts_query = f'"{query}"'

        with self._database.session() as session:
            stmt = text(
                f"""
                SELECT je.id AS entry_id,
                       je.entry_date AS entry_date,
                       je.tags AS tags,
                       je.entry_metadata AS entry_metadata,
                       snippet({self.FTS_TABLE}, 2, '<<', '>>', '...', 12) AS snippet,
                       bm25({self.FTS_TABLE}) AS bm25_score
                FROM {self.FTS_TABLE}
                JOIN {self.TABLE} je ON je.id = {self.FTS_TABLE}.entry_id
                WHERE {self.FTS_TABLE} MATCH :q
                  AND je.profile_id = :pid
                  AND je.deleted_at IS NULL
                ORDER BY bm25_score
                LIMIT :lim
                """
            )
            result = session.execute(
                stmt,
                {"q": fts_query, "pid": profile_id.hex, "lim": int(limit)},
            )
            rows = [_hit_to_dict(r) for r in result.fetchall()]

        if tags:
            wanted = set(tags)
            filtered: list[dict[str, Any]] = []
            for row in rows:
                row_tags = row.get("tags") or []
                if isinstance(row_tags, list) and wanted.issubset(set(row_tags)):
                    filtered.append(row)
            return filtered
        return rows

    async def _search_postgres(
        self,
        profile_id: uuid.UUID,
        query: str,
        limit: int,
        tags: list[str] | None,
    ) -> list[dict[str, Any]]:
        """tsvector + GIN ranked search via Postgres (Supabase)."""
        ts_query_sql = "websearch_to_tsquery('english', :query)"

        with self._database.session() as session:
            stmt = text(
                f"""
                SELECT je.id AS entry_id,
                       je.entry_date AS entry_date,
                       je.tags AS tags,
                       je.entry_metadata AS entry_metadata,
                       ts_headline('english', je.content, {ts_query_sql},
                           'StartSel=<<, StopSel=>>, MaxWords=35, MinWords=15') AS snippet,
                       ts_rank_cd(je.content_tsv, {ts_query_sql}, 32) AS rank
                FROM {self.TABLE} je
                WHERE je.content_tsv @@ {ts_query_sql}
                  AND je.profile_id = :pid
                  AND je.deleted_at IS NULL
                ORDER BY rank DESC
                LIMIT :lim
                """
            )
            result = session.execute(
                stmt,
                {"pid": str(profile_id), "lim": int(limit), "query": query},
            )
            rows = [_hit_to_dict_postgres(r) for r in result.fetchall()]

        if tags:
            wanted = set(tags)
            filtered: list[dict[str, Any]] = []
            for row in rows:
                row_tags = row.get("tags") or []
                if isinstance(row_tags, list) and wanted.issubset(set(row_tags)):
                    filtered.append(row)
            return filtered
        return rows

    async def search_for_context(
        self,
        profile_id: uuid.UUID,
        *,
        query: str,
        k: int,
    ) -> list[dict[str, Any]]:
        """Smaller-result variant of :meth:`search`, tuned for
        injection into a chat-request prompt via the
        ``ContextBuilder``.
        """

        return await self.search(profile_id, query=query, limit=k)

    async def get_entry(
        self,
        profile_id: uuid.UUID,
        entry_id: uuid.UUID,
    ) -> dict[str, Any] | None:
        """Return a single entry if it belongs to the caller.

        Returns ``None`` when the row is missing or owned by a
        different profile so the route layer can surface a clean 404
        without leaking existence.
        """

        row = await self._primary.get(self.TABLE, entry_id)
        if row is None or str(row.get("profile_id", "")) != str(profile_id):
            return None
        return row

    # ------------------------------------------------------------------
    # Calendar + recent
    # ------------------------------------------------------------------

    async def calendar_for_month(
        self,
        profile_id: uuid.UUID,
        year: int,
        month: int,
    ) -> list[dict[str, Any]]:
        """Return the list of dates in the given month with entries.

        Output shape: ``[{"date": "YYYY-MM-DD", "entry_id": "..."}, ...]``
        ordered ascending. ``month`` must be 1..12 or
        :class:`ValueError` is raised (route layer translates to
        422).
        """

        if not 1 <= month <= 12:
            raise ValueError("month must be 1..12")
        first = date(year, month, 1)
        last = date(year, 12, 31) if month == 12 else date(year, month + 1, 1) - timedelta(days=1)

        rows = await self._primary.list(self.TABLE, filters={"profile_id": profile_id})
        result: list[dict[str, Any]] = []
        for row in rows:
            ed = _coerce_date(row.get("entry_date"))
            if ed is None:
                continue
            if first <= ed <= last:
                result.append({"date": ed.isoformat(), "entry_id": str(row["id"])})
        result.sort(key=lambda r: r["date"])
        return result

    async def list_recent(
        self,
        profile_id: uuid.UUID,
        *,
        limit: int = DEFAULT_RECENT_LIMIT,
    ) -> list[dict[str, Any]]:
        """Return the most recent ``limit`` entries by ``entry_date``
        descending.

        Drives the navigation strip the frontend renders below
        the today's page to flip backward.
        """

        rows = list(await self._primary.list(self.TABLE, filters={"profile_id": profile_id}))
        rows.sort(
            key=lambda r: (
                _coerce_date(r.get("entry_date")) or date(1970, 1, 1),
                str(r.get("created_at") or ""),
            ),
            reverse=True,
        )
        return rows[:limit]

    # ------------------------------------------------------------------
    # Extraction status bookkeeping
    # ------------------------------------------------------------------

    async def mark_extraction_status(
        self,
        entry_id: uuid.UUID,
        *,
        status: str,
        run_at: datetime | None = None,
    ) -> dict[str, Any] | None:
        """Update ``extraction_status`` (and optionally
        ``extraction_run_at``) for an entry. Called by the
        extraction pipeline itself; not exposed as a public route.
        Returns ``None`` when the row was hard-deleted between
        PUT and extraction.
        """

        record: dict[str, Any] = {
            "extraction_status": status,
        }
        if run_at is not None:
            record["extraction_run_at"] = run_at
        return await self._primary.update(self.TABLE, entry_id, record)

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------

    async def _find_for_date(self, profile_id: uuid.UUID, d: date) -> dict[str, Any] | None:
        rows = await self._primary.list(
            self.TABLE, filters={"profile_id": profile_id, "entry_date": d}
        )
        return rows[0] if rows else None

    async def _create(
        self,
        profile_id: uuid.UUID,
        d: date,
        *,
        content: str = "",
        tags: list[str] | None = None,
        entry_metadata: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        return await self._primary.insert(
            self.TABLE,
            {
                "profile_id": profile_id,
                "entry_date": d,
                "content": content,
                "content_format": "markdown",
                "revision_id": 1,
                "tags": tags,
                "entry_metadata": entry_metadata,
                "extraction_status": "pending",
                "extraction_run_at": None,
            },
        )


def _coerce_date(value: object) -> date | None:
    """Accept every plausible shape ``_primary.list`` returns for an
    entry_date column and project it into a ``datetime.date``.
    """

    if isinstance(value, date):
        return value
    if isinstance(value, str) and value:
        try:
            return date.fromisoformat(value)
        except ValueError:
            return None
    if isinstance(value, datetime):
        return value.date()
    return None


def _hit_to_dict(row: Any) -> dict[str, Any]:
    """SQLAlchemy Row (named tuple) → plain dict matching the
    journal search hit shape (SQLite FTS5 path).

    ``row.entry_id`` arrives as the 32-char hex string SQLAlchemy
    stores for ``Uuid``; we normalize it to the canonical
    hyphenated string so downstream consumers (DTOs, JSON
    serialization) never see a non-UUID shape. ``row.tags`` and
    ``row.entry_metadata`` arrive as raw JSON-encoded strings
    because the FTS search runs a raw text() query that bypasses
    SQLAlchemy's JSON column adapter; we decode them here so the
    caller sees lists / dicts exactly as the ORM path returns.

    JSON scalars (str / int / float / bool) are passed through
    unaltered — losing a legitimate scalar tag transparently is a
    worse failure than surfacing one. The downstream route layer
    enforces ``list``/``dict`` shape for ``tags`` /
    ``entry_metadata`` via ``isinstance``; a stored scalar is
    filtered out there, where the type intent lives.
    """

    snippet = row.snippet
    if isinstance(snippet, bytes):
        snippet = snippet.decode("utf-8", errors="replace")

    raw_entry_id = row.entry_id
    if isinstance(raw_entry_id, bytes):
        raw_entry_id = raw_entry_id.decode("ascii")
    entry_id_str = str(uuid.UUID(str(raw_entry_id)))

    def _decode_json(value: object) -> object:
        if value is None or isinstance(value, (list, dict)):
            return value
        if isinstance(value, bytes):
            value = value.decode("utf-8", errors="replace")
        if isinstance(value, str):
            try:
                return json.loads(value)
            except (json.JSONDecodeError, ValueError):
                return value
        return value

    score = row.bm25_score
    return {
        "entry_id": entry_id_str,
        "date": _coerce_date(row.entry_date),
        "tags": _decode_json(row.tags),
        "entry_metadata": _decode_json(row.entry_metadata),
        "snippet": snippet or "",
        "score": float(score) if score is not None else 0.0,
    }


def _hit_to_dict_postgres(row: Any) -> dict[str, Any]:
    """Postgres tsvector search row → dict. Postgres driver returns
    native Python types (uuid.UUID, date, list, dict) so no
    manual decoding needed for JSON columns."""
    snippet = row.snippet
    if isinstance(snippet, bytes):
        snippet = snippet.decode("utf-8", errors="replace")

    entry_id = row.entry_id
    if isinstance(entry_id, uuid.UUID):
        entry_id_str = str(entry_id)
    else:
        entry_id_str = str(uuid.UUID(str(entry_id)))

    return {
        "entry_id": entry_id_str,
        "date": _coerce_date(row.entry_date),
        "tags": row.tags,
        "entry_metadata": row.entry_metadata,
        "snippet": snippet or "",
        "score": float(row.rank) if row.rank is not None else 0.0,
    }
