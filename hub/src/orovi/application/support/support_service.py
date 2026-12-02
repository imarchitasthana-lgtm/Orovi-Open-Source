"""Customer support service.

Responsibilities:

* Persist support tickets through the primary ``TableStore`` (the
  ``support_tickets`` table — local SQLite in dev, Supabase in
  production).
* List and close tickets for the support inbox.
* Build the privacy-safe diagnostics payload. The one hard rule of this
  module: **diagnostics must never include user content** (journal
  text, task titles, notes). It reports environment + subsystem facts
  only, so a user can paste a diagnostics block without leaking their
  private life.
"""

from __future__ import annotations

from collections.abc import Sequence
from datetime import UTC, datetime
from typing import Any
from uuid import UUID, uuid4

from orovi.application.dto.support_dto import (
    SupportDiagnosticsOut,
    SupportTicketIn,
    SupportTicketOut,
)
from orovi.config import Settings
from orovi.infrastructure.storage.table_store import TableStore

SUPPORT_TABLE = "support_tickets"


class SupportTicketNotFoundError(LookupError):
    """Raised when a ticket id does not exist."""


def _to_out(record: dict[str, Any]) -> SupportTicketOut:
    return SupportTicketOut(
        id=str(record["id"]),
        created_at=record["created_at"],
        updated_at=record["updated_at"],
        subject=record["subject"],
        message=record["message"],
        contact=record.get("contact"),
        category=record["category"],
        status=record["status"],
        resolved_at=record.get("resolved_at"),
    )


class SupportService:
    """Stores and serves support tickets + diagnostics."""

    def __init__(self, *, store: TableStore, settings: Settings) -> None:
        self._store = store
        self._settings = settings

    async def create_ticket(self, payload: SupportTicketIn) -> SupportTicketOut:
        """Store a new ticket and return it with its generated id."""
        now = datetime.now(UTC)
        record = await self._store.insert(
            SUPPORT_TABLE,
            {
                "id": uuid4(),
                "created_at": now,
                "updated_at": now,
                "subject": payload.subject,
                "message": payload.message,
                "contact": payload.contact,
                "category": payload.category,
                "status": "open",
                "resolved_at": None,
            },
        )
        return _to_out(record)

    async def list_tickets(self, *, status_filter: str | None = None) -> Sequence[SupportTicketOut]:
        """List tickets, newest first (optionally filtered by status)."""
        filters: dict[str, Any] = {}
        if status_filter:
            filters["status"] = status_filter
        records = await self._store.list(SUPPORT_TABLE, filters=filters)
        ordered = sorted(records, key=lambda r: r["created_at"], reverse=True)
        return [_to_out(record) for record in ordered]

    async def close_ticket(self, ticket_id: UUID) -> SupportTicketOut:
        """Mark a ticket closed (idempotent)."""
        now = datetime.now(UTC)
        record = await self._store.update(
            SUPPORT_TABLE,
            ticket_id,
            {"status": "closed", "resolved_at": now},
        )
        if record is None:
            raise SupportTicketNotFoundError(f"no ticket with id {ticket_id}")
        return _to_out(record)

    def diagnostics(self) -> SupportDiagnosticsOut:
        """Non-personal system facts (never user content — see module doc)."""
        database_url = self._settings.database_url
        driver = database_url.split(":", 1)[0] if ":" in database_url else "unknown"
        return SupportDiagnosticsOut(
            orovi_env=self._settings.orovi_env,
            storage_backend=self._settings.primary_storage,
            database_driver=driver,
            ai_provider="cloud",
            ai_configured=(
                not self._settings.ai_disabled
                and self._settings.cloud_ai_enabled
                and bool(self._settings.cloud_ai_api_key)
            ),
            ai_default_model=self._settings.ai_default_active_model,
            social_provider=self._settings.social_provider,
            social_configured=bool(
                self._settings.social_x_api_key and self._settings.social_x_api_secret
            ),
            server_time=datetime.now(UTC).isoformat(),
        )
