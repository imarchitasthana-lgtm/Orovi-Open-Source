"""Public beta waitlist endpoints.

* ``POST /api/v1/waitlist/signup`` — record a waitlist signup.

Unauthenticated **by design**: this serves the public marketing page
``/beta-signup`` for visitors with no account. Abuse controls, in
order of what they hit first:

1. DTO validation (email shape, length, disposable-domain screen).
2. Per-IP sliding-window rate limit (in-process).
3. Store-level uniqueness — the DB rejects duplicates the pre-check
   missed (race path), and the service converts that into a friendly
   ``already_registered`` result.

The browser never talks to Supabase for this table. The hub holds the
service-role key server-side; ``beta_waitlist`` has RLS enabled with
zero policies on Supabase, so anon/authenticated roles can't touch it
even with the anon key.
"""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, HTTPException, Request, Response, status

from orovi.application.dto.waitlist_dto import WaitlistSignupIn
from orovi.application.waitlist.waitlist_service import (
    WaitlistRateLimitedError,
    WaitlistService,
)
from orovi.presentation.api.responses import ok

router = APIRouter(prefix="/waitlist", tags=["waitlist"])


def _service(request: Request) -> WaitlistService:
    service: WaitlistService = request.app.state.container.waitlist_service
    return service


def _client_ip(request: Request) -> str | None:
    """Best-effort client IP for rate limiting.

    Behind the production reverse proxy the socket address is the
    proxy itself, so prefer forwarded headers when present. The value
    is only ever a rate-limit bucket key — never an identity or an
    audit record, so spoofing it merely shifts which bucket a spammer
    lands in (the proxy overwrites the header at the edge).
    """
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        # First hop is the original client.
        return forwarded.split(",")[0].strip()
    if request.client is not None:
        return request.client.host
    return None


@router.post("/signup")
async def signup(
    request: Request,
    body: WaitlistSignupIn,
    response: Response,
) -> dict[str, Any]:
    """Record a public beta waitlist signup.

    Returns 201 with the entry (``already_registered=false``) on first
    signup, 200 with ``already_registered=true`` when the email is
    already on the list, 429 when the client IP is rate limited.
    """
    service = _service(request)
    client_ip = _client_ip(request)

    try:
        result = await service.signup(body, client_ip=client_ip)
    except WaitlistRateLimitedError as exc:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail={
                "code": "rate_limited",
                "message": "Too many signup attempts. Please try again later.",
            },
        ) from exc

    if result.get("already_registered"):
        # Duplicate is a success state — same resource, not an error.
        response.status_code = status.HTTP_200_OK
    else:
        response.status_code = status.HTTP_201_CREATED
    return ok(result)


@router.get("/count")
async def count(request: Request) -> dict[str, Any]:
    """Only disclose the count, never signup addresses."""
    rows = await request.app.state.container.primary_store.list("beta_waitlist")
    return ok({"count": len(rows)})
