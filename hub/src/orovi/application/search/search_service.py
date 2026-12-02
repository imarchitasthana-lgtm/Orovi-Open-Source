"""SearchService — real, store-portable global search over hub data.

Why this exists: the web app previously rendered a client-side mock
index (invented tasks, goals, books, people) so the command palette
looked populated. That is the single worst "fake data" surface in the
product, so search now runs on the hub against rows the user actually
owns.

Scope: tasks (assigned to the caller), goals (owned by the caller),
journal entries (owned by the caller), and AI conversations (owned by
the caller). These are the four entity families with real hub CRUD and
real web detail routes today; adding an entity family means adding one
``_search_*`` method here plus its web route deep-link, nothing else.

Matching is deliberately simple: the store protocol (``TableStore``)
only supports equality filters, so we load the caller's rows for each
entity and score them in Python with a case-insensitive substring
match. At personal-scale row counts this is fast (hundreds of rows),
and it is portable across both the SQLite and Supabase storage
adapters with no raw SQL. Ranking favors title hits (weight 3) over
body hits (weight 1) so a query like "report" surfaces the task
"Write report" before a journal entry that merely mentions reports.

The result shape mirrors the wire contract the web ``SearchHit``
schema expects (id / title / subtitle / category / icon / status /
preview / href / lastUpdated) so the palette can render hub-owned hits
without a client-side adapter.
"""

from __future__ import annotations

import uuid
from typing import Any

from orovi.infrastructure.storage.table_store import TableStore

# Canonical group ordering — the order the palette should present
# categories in, from most actionable to most reflective.
CATEGORY_ORDER = (
    "Tasks",
    "Projects",
    "Goals",
    "Calendar",
    "Notes",
    "Journal",
    "Reading",
    "AI Chats",
)

# Web-facing icon names; the palette maps them onto lucide icons.
_CATEGORY_ICON = {
    "Projects": "FolderKanban",
    "Calendar": "Calendar",
    "Notes": "FileText",
    "Reading": "BookMarked",
    "Tasks": "CheckCircle2",
    "Goals": "Target",
    "Journal": "BookOpen",
    "AI Chats": "MessageSquare",
}

_HREF_PREFIX = {
    "Projects": "/projects",
    "Calendar": "/calendar",
    "Notes": "/notes",
    "Reading": "/reading",
    "Tasks": "/tasks",
    "Goals": "/goals",
    "Journal": "/journal",
    "AI Chats": "/chat",
}


class SearchService:
    """Cross-entity, substring-ranked search for one profile."""

    DEFAULT_LIMIT_PER_GROUP = 8

    def __init__(self, primary_store: TableStore) -> None:
        self._primary = primary_store

    async def search(
        self,
        profile_id: uuid.UUID,
        *,
        query: str,
        limit_per_group: int = DEFAULT_LIMIT_PER_GROUP,
    ) -> dict[str, Any]:
        """Return grouped hits for ``query`` across the caller's data.

        Output shape::

            {
              "groups": [
                {"category": "Tasks",
                 "items": [<SearchHit-shape dict>, ...]},
                ...
              ],
              "total": <int>,
            }

        Empty / whitespace-only queries return zero groups. Per-group
        results are capped at ``limit_per_group`` so a common word
        cannot flood the palette from one entity family.
        """

        terms = _tokenize(query)
        if not terms:
            return {"groups": [], "total": 0}

        raw: list[tuple[str, dict[str, Any]]] = []
        raw.extend(("Tasks", row) for row in await self._tasks(profile_id))
        raw.extend(("Goals", row) for row in await self._goals(profile_id))
        raw.extend(("Journal", row) for row in await self._journal(profile_id))
        raw.extend(("AI Chats", row) for row in await self._conversations(profile_id))
        raw.extend(
            ("Calendar", row)
            for row in await self._primary.list(
                "calendar_events", filters={"created_by_id": profile_id}
            )
        )
        raw.extend(
            ("Reading", row)
            for row in await self._primary.list("books", filters={"profile_id": profile_id})
        )
        for kind, category in (("projects", "Projects"), ("notes", "Notes")):
            for record in await self._primary.list(
                "product_records", filters={"profile_id": profile_id, "kind": kind}
            ):
                # Identity is from the record, never its editable payload.
                raw.append(
                    (
                        category,
                        {
                            **(record.get("payload") or {}),
                            "id": record["id"],
                            "created_at": record.get("created_at"),
                            "updated_at": record.get("updated_at"),
                        },
                    )
                )

        # Score every candidate, then keep only real hits. Each entry
        # is (score, casefolded title, (category, row)).
        scored: list[tuple[int, str, tuple[str, dict[str, Any]]]] = []
        for category, row in raw:
            title, body = _searchable(row, category)
            if not title and not body:
                continue
            score = _score(terms, title, body)
            if score <= 0:
                continue
            scored.append((score, title.casefold(), (category, row)))

        # Rank within the whole result set first (score desc, then
        # title), then slice per category so every group can contribute.
        scored.sort(key=lambda item: (-item[0], item[1]))
        picked: dict[str, list[dict[str, Any]]] = {c: [] for c in CATEGORY_ORDER}
        for _score_value, _title, (category, row) in scored:
            group = picked[category]
            if len(group) >= limit_per_group:
                continue
            group.append(self._to_hit(category, row))

        groups = [
            {"category": category, "items": picked[category]}
            for category in CATEGORY_ORDER
            if picked[category]
        ]
        total = sum(len(g["items"]) for g in groups)
        return {"groups": groups, "total": total}

    # ------------------------------------------------------------------
    # Per-entity loading (equality-filtered to the caller)
    # ------------------------------------------------------------------

    async def _tasks(self, profile_id: uuid.UUID) -> list[dict[str, Any]]:
        return list(await self._primary.list("tasks", filters={"assigned_to_id": profile_id}))

    async def _goals(self, profile_id: uuid.UUID) -> list[dict[str, Any]]:
        return list(await self._primary.list("goals", filters={"profile_id": profile_id}))

    async def _journal(self, profile_id: uuid.UUID) -> list[dict[str, Any]]:
        rows = list(await self._primary.list("journal_entries", filters={"profile_id": profile_id}))
        # Skip the empty "today" rows the hub auto-creates on first
        # visit — an empty shell is not searchable content.
        return [row for row in rows if str(row.get("content") or "").strip()]

    async def _conversations(self, profile_id: uuid.UUID) -> list[dict[str, Any]]:
        rows = list(
            await self._primary.list("ai_conversations", filters={"profile_id": profile_id})
        )
        # Untitled auto-created conversations ("Conversation <date>")
        # are still the user's own rows and searchable by that label;
        # only fully empty titles are skipped.
        return [row for row in rows if str(row.get("title") or "").strip()]

    # ------------------------------------------------------------------
    # Hit projection
    # ------------------------------------------------------------------

    def _to_hit(self, category: str, row: dict[str, Any]) -> dict[str, Any]:
        """Project an entity row onto the wire ``SearchHit`` shape.

        Optional keys (``subtitle`` / ``status`` / ``lastUpdated``)
        are omitted rather than sent as ``null`` so the web schema can
        type them as plain optionals.
        """

        title, body = _searchable(row, category)
        preview = _snippet(body, max_len=140)
        hit: dict[str, Any] = {
            "id": str(row["id"]),
            "title": title,
            "category": category,
            "icon": _CATEGORY_ICON[category],
            "preview": preview,
            "href": f"{_HREF_PREFIX[category]}/{row['id']}",
        }
        subtitle = _subtitle(category, row)
        if category == "Calendar":
            hit["href"] = "/calendar"
        if subtitle:
            hit["subtitle"] = subtitle
        status = _status(category, row)
        if status:
            hit["status"] = status
        touched = row.get("updated_at") or row.get("created_at")
        if touched is not None:
            hit["lastUpdated"] = touched
        return hit


# ----------------------------------------------------------------------
# Pure helpers (unit-testable without a store)
# ----------------------------------------------------------------------


def _tokenize(query: str) -> list[str]:
    """Lowercase, whitespace-split query terms (max 3 chars ignored)."""

    return [t for t in query.casefold().replace('"', " ").split() if len(t) >= 2]


def _searchable(row: dict[str, Any], category: str) -> tuple[str, str]:
    """Return the (title, body) text pair for an entity row."""

    if category == "Tasks":
        return str(row.get("title") or ""), str(row.get("description") or "")
    if category == "Goals":
        title = str(row.get("title") or "")
        body = " ".join(str(row.get(field) or "") for field in ("description", "motivation"))
        return title, body
    if category == "Journal":
        return _journal_label(row), str(row.get("content") or "")
    if category == "AI Chats":
        return str(row.get("title") or ""), ""
    if category in {"Notes", "Projects"}:
        return str(row.get("title") or ""), " ".join(
            str(row.get(field) or "") for field in ("content", "body", "description", "tags")
        )
    if category == "Calendar":
        return str(row.get("title") or ""), " ".join(
            str(row.get(field) or "") for field in ("description", "location")
        )
    if category == "Reading":
        return str(row.get("title") or ""), str(row.get("author") or "")
    return str(row.get("title") or ""), ""


def _journal_label(row: dict[str, Any]) -> str:
    """Title a journal entry by its date, e.g. ``Journal · 2026-08-17``."""

    raw = row.get("entry_date")
    if raw is not None:
        return f"Journal · {raw}"
    return "Journal entry"


def _subtitle(category: str, row: dict[str, Any]) -> str | None:
    if category == "Tasks":
        return str(row.get("task_type") or row.get("status") or "") or None
    if category == "Goals":
        area = str(row.get("area") or "")
        return area.replace("_", " ").title() if area else None
    if category == "Journal":
        return str(row.get("entry_date") or "") or None
    if category == "AI Chats":
        return "AI Chat"
    return None


def _status(category: str, row: dict[str, Any]) -> str | None:
    if category == "Tasks":
        return str(row.get("status") or "")
    if category == "Goals":
        return str(row.get("status") or "")
    return None


def _score(terms: list[str], title: str, body: str) -> int:
    """Rank a row: +3 per term in the title, +1 per term in the body.

    Returns 0 when no term matched, so callers can drop the row.
    """

    title_l = title.casefold()
    body_l = body.casefold()
    score = 0
    for term in terms:
        if term in title_l:
            score += 3
        elif term in body_l:
            score += 1
    return score


def _snippet(text: str, *, max_len: int = 140) -> str:
    """First ``max_len`` chars of a body, normalized for the palette."""

    cleaned = " ".join(text.split())
    if len(cleaned) <= max_len:
        return cleaned
    return cleaned[: max_len - 1].rstrip() + "…"
