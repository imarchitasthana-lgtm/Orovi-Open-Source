"""Support inbox CLI — triage tickets without opening the browser.

Reads tickets through the container's primary store (local SQLite in
dev, Supabase in production) — no server process needed. Tickets are
*the maker's* inbox: everything users send lands here.

Usage (from hub/):

    .venv/bin/python -m scripts.support_inbox                    # open tickets
    .venv/bin/python -m scripts.support_inbox --status all
    .venv/bin/python -m scripts.support_inbox --show <id>
    .venv/bin/python -m scripts.support_inbox --close <id>
    .venv/bin/python -m scripts.support_inbox --export tickets.json

Exit codes: 0 ok, 2 usage/not-found error.
"""

from __future__ import annotations

import argparse
import asyncio
import json
import sys
from datetime import datetime
from typing import Any, NoReturn
from uuid import UUID

from orovi.config import get_settings
from orovi.di.container import Container

SUPPORT_TABLE = "support_tickets"


def _fail(message: str) -> NoReturn:
    print(f"support_inbox: error: {message}", file=sys.stderr)
    raise SystemExit(2)


def _as_dt(value: Any) -> datetime:
    if isinstance(value, datetime):
        return value
    return datetime.fromisoformat(str(value))


def _short(value: str) -> str:
    return value[:8]


def _print_table(rows: list[dict[str, Any]], show_all: bool) -> None:
    print(f"{'id':<10} {'created':<20} {'status':<7} {'category':<10} subject")
    print("-" * 78)
    for row in rows:
        print(
            f"{_short(str(row['id'])):<10} "
            f"{_as_dt(row['created_at']).strftime('%Y-%m-%d %H:%M'):<20} "
            f"{row['status']:<7} {row['category']:<10} {row['subject'][:44]}"
        )
    if not rows:
        print("(none)")
    print(f"\n{len(rows)} ticket(s)" + ("" if show_all else " — add --status all to see closed"))


async def _list(container: Container, status_filter: str | None) -> int:
    filters: dict[str, Any] = {}
    if status_filter:
        filters["status"] = status_filter
    rows: list[dict[str, Any]] = await container.primary_store.list(SUPPORT_TABLE, filters=filters)
    rows.sort(key=lambda r: _as_dt(r["created_at"]), reverse=True)
    _print_table(rows, show_all=status_filter == "all")
    return 0


async def _show(container: Container, ticket_id: str) -> int:
    try:
        record = await container.primary_store.get(SUPPORT_TABLE, UUID(ticket_id))
    except ValueError:
        _fail(f"not a valid ticket id: {ticket_id}")
    if record is None:
        _fail(f"no ticket with id {ticket_id}")
    print(f"id:       {record['id']}")
    print(f"created:  {_as_dt(record['created_at']).isoformat()}")
    print(f"status:   {record['status']}")
    print(f"category: {record['category']}")
    print(f"contact:  {record.get('contact') or '(none)'}")
    print(f"subject:  {record['subject']}")
    print("-" * 60)
    print(record["message"])
    return 0


async def _close(container: Container, ticket_id: str) -> int:
    try:
        record = await container.primary_store.update(
            SUPPORT_TABLE,
            UUID(ticket_id),
            {"status": "closed", "resolved_at": datetime.now()},
        )
    except ValueError:
        _fail(f"not a valid ticket id: {ticket_id}")
    if record is None:
        _fail(f"no ticket with id {ticket_id}")
    print(f"closed {record['id']}")
    return 0


async def _export(container: Container, path: str) -> int:
    rows: list[dict[str, Any]] = await container.primary_store.list(SUPPORT_TABLE)
    rows.sort(key=lambda r: _as_dt(r["created_at"]), reverse=True)
    for row in rows:
        row["id"] = str(row["id"])
        row["created_at"] = _as_dt(row["created_at"]).isoformat()
        if row.get("updated_at"):
            row["updated_at"] = _as_dt(row["updated_at"]).isoformat()
        if row.get("resolved_at"):
            row["resolved_at"] = _as_dt(row["resolved_at"]).isoformat()
    with open(path, "w", encoding="utf-8") as handle:
        json.dump(rows, handle, indent=2, ensure_ascii=False)
    print(f"exported {len(rows)} ticket(s) to {path}")
    return 0


async def _run(args: argparse.Namespace) -> int:
    container = Container(get_settings())
    if args.show:
        return await _show(container, args.show)
    if args.close:
        return await _close(container, args.close)
    if args.export:
        return await _export(container, args.export)
    return await _list(container, args.status)


def main() -> int:
    parser = argparse.ArgumentParser(description="Orovi support inbox (triage tickets).")
    parser.add_argument("--status", choices=["open", "closed", "all"], default="open")
    parser.add_argument("--show", metavar="ID", help="print one full ticket")
    parser.add_argument("--close", metavar="ID", help="close one ticket")
    parser.add_argument("--export", metavar="PATH", help="export all tickets to JSON")
    args = parser.parse_args()
    return asyncio.run(_run(args))


if __name__ == "__main__":
    raise SystemExit(main())
