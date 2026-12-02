"""Tests for the support service (tickets + privacy-safe diagnostics)."""

from __future__ import annotations

import uuid
from collections.abc import Mapping, Sequence
from datetime import UTC, datetime, timedelta
from typing import Any

import pytest

from orovi.application.dto.support_dto import SupportTicketIn
from orovi.application.support.support_service import (
    SUPPORT_TABLE,
    SupportService,
    SupportTicketNotFoundError,
)
from orovi.config import Settings


class FakeStore:
    """In-memory stand-in for the TableStore contract the service uses."""

    def __init__(self) -> None:
        self.rows: list[dict[str, Any]] = []

    async def insert(self, table: str, record: dict[str, Any]) -> dict[str, Any]:
        assert table == SUPPORT_TABLE
        self.rows.append(dict(record))
        return dict(record)

    async def list(
        self,
        table: str,
        *,
        filters: Mapping[str, Any] | None = None,
    ) -> Sequence[dict[str, Any]]:
        assert table == SUPPORT_TABLE
        result = list(self.rows)
        if filters:
            for key, value in filters.items():
                result = [row for row in result if row.get(key) == value]
        return result

    async def update(
        self,
        table: str,
        record_id: uuid.UUID,
        record: dict[str, Any],
        *,
        where: Mapping[str, Any] | None = None,
    ) -> dict[str, Any] | None:
        assert table == SUPPORT_TABLE
        for row in self.rows:
            if row["id"] == record_id:
                row.update(record)
                return dict(row)
        return None


def _settings(**overrides: str | bool) -> Settings:
    base: dict[str, str | bool] = {
        "DATABASE_URL": "sqlite:///./orovi.db",
        "PRIMARY_STORAGE": "local",
        "OROVI_ENV": "development",
        "CLOUD_AI_DEFAULT_MODEL": "test-model",
        "SOCIAL_PROVIDER": "webhook",
    }
    base.update(overrides)
    return Settings(**base)


def _ticket(**overrides: str) -> SupportTicketIn:
    values: dict[str, str] = {
        "subject": "Journal sync failed",
        "message": "My journal won't sync after the update — it spins forever.",
        "category": "bug",
    }
    values.update(overrides)
    return SupportTicketIn(**values)


def _service(fake: FakeStore | None = None, settings: Settings | None = None) -> SupportService:
    return SupportService(store=fake or FakeStore(), settings=settings or _settings())


@pytest.mark.asyncio
async def test_create_ticket_echoes_fields_and_opens() -> None:
    service = _service()
    ticket = await service.create_ticket(_ticket(contact="user@example.com"))

    assert ticket.id
    assert ticket.status == "open"
    assert ticket.category == "bug"
    assert ticket.subject == "Journal sync failed"
    assert ticket.contact == "user@example.com"
    assert ticket.resolved_at is None


@pytest.mark.asyncio
async def test_list_is_newest_first() -> None:
    store = FakeStore()
    service = _service(store)
    now = datetime.now(UTC)
    for offset in (0, 1, 2):
        store.rows.append(
            {
                "id": uuid.uuid4(),
                "created_at": now + timedelta(hours=offset),
                "updated_at": now,
                "subject": f"ticket {offset}",
                "message": "x" * 20,
                "contact": None,
                "category": "general",
                "status": "open",
                "resolved_at": None,
            }
        )

    tickets = await service.list_tickets()
    assert [t.subject for t in tickets] == ["ticket 2", "ticket 1", "ticket 0"]


@pytest.mark.asyncio
async def test_list_filters_by_status() -> None:
    store = FakeStore()
    service = _service(store)
    now = datetime.now(UTC)
    for status_value in ("open", "closed", "open"):
        store.rows.append(
            {
                "id": uuid.uuid4(),
                "created_at": now,
                "updated_at": now,
                "subject": f"ticket {status_value}",
                "message": "x" * 20,
                "contact": None,
                "category": "general",
                "status": status_value,
                "resolved_at": None,
            }
        )

    open_tickets = await service.list_tickets(status_filter="open")
    assert [t.subject for t in open_tickets] == ["ticket open", "ticket open"]


@pytest.mark.asyncio
async def test_close_ticket_sets_status_and_resolved_at() -> None:
    store = FakeStore()
    service = _service(store)
    ticket = await service.create_ticket(_ticket())

    closed = await service.close_ticket(uuid.UUID(ticket.id))
    assert closed.status == "closed"
    assert closed.resolved_at is not None

    # Closing again is idempotent.
    closed_again = await service.close_ticket(uuid.UUID(ticket.id))
    assert closed_again.status == "closed"


@pytest.mark.asyncio
async def test_close_missing_ticket_raises() -> None:
    service = _service()
    with pytest.raises(SupportTicketNotFoundError):
        await service.close_ticket(uuid.uuid4())


def test_diagnostics_never_contains_user_content() -> None:
    service = _service(settings=_settings(SOCIAL_X_API_KEY="k", SOCIAL_X_API_SECRET="s"))
    diag = service.diagnostics()

    payload = diag.model_dump()
    # The privacy contract: no free-text user content in diagnostics.
    for forbidden in ("message", "subject", "contact", "journal", "task"):
        assert forbidden not in payload

    assert diag.orovi_env == "development"
    assert diag.storage_backend == "local"
    assert diag.database_driver == "sqlite"
    assert diag.ai_default_model == "cloud:test-model"
    assert diag.social_configured is True


def test_diagnostics_social_not_configured() -> None:
    service = _service(settings=_settings())
    assert service.diagnostics().social_configured is False
