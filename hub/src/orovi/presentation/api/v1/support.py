"""Customer support endpoints.

* ``POST /api/v1/support/tickets`` — submit a support ticket.
* ``GET  /api/v1/support/tickets`` — list tickets (newest first),
  optional ``?status=open|closed`` filter.
* ``PATCH /api/v1/support/tickets/{id}/close`` — close a ticket.
* ``GET  /api/v1/support/diagnostics`` — privacy-safe system facts for
  triage (never user content; see ``support_service.py``).
"""

from __future__ import annotations

from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status

from orovi.application.dto.support_dto import SupportTicketIn
from orovi.application.security.principal import Principal
from orovi.application.support.support_service import SupportTicketNotFoundError
from orovi.presentation.api.dependencies import get_current_principal
from orovi.presentation.api.responses import ok

router = APIRouter(prefix="/support", tags=["support"])


def _service(request: Request) -> Any:
    return request.app.state.container.support_service


@router.post("/tickets")
async def create_ticket(
    request: Request,
    body: SupportTicketIn,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
) -> dict[str, Any]:
    ticket = await _service(request).create_ticket(body)
    return ok(ticket.model_dump(mode="json"))


@router.get("/tickets")
async def list_tickets(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
    status_filter: str | None = Query(default=None, alias="status"),
) -> dict[str, Any]:
    if status_filter not in (None, "open", "closed"):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={"code": "validation_error", "message": "status must be 'open' or 'closed'"},
        )
    tickets = await _service(request).list_tickets(status_filter=status_filter)
    return ok([ticket.model_dump(mode="json") for ticket in tickets])


@router.patch("/tickets/{ticket_id}/close")
async def close_ticket(
    request: Request,
    ticket_id: UUID,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
) -> dict[str, Any]:
    try:
        ticket = await _service(request).close_ticket(ticket_id)
    except SupportTicketNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "ticket_not_found", "message": str(exc)},
        ) from exc
    return ok(ticket.model_dump(mode="json"))


@router.get("/diagnostics")
async def get_diagnostics(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
) -> dict[str, Any]:
    return ok(_service(request).diagnostics().model_dump(mode="json"))
