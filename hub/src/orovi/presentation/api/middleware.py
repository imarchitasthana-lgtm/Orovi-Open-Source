"""Phase 4 production hardening — security headers + correlation ID.

Four middlewares wired in :func:`install_security_middleware`:

* :class:`RequestLimitsMiddleware` bounds API/readiness admission and
  request bodies, marks private responses no-store, and records route-template
  timing events. Liveness bypasses admission limits.

* :class:`CorrelationIdMiddleware` accepts an inbound ``X-Request-ID``
  header (validated as 8-64 hex characters), generates a UUID4 hex
  when absent, binds it to a :class:`contextvars.ContextVar` so the
  structlog ``merge_contextvars`` processor attaches it to every log
  line emitted inside the request handler, and echoes the resolved
  value back in the ``X-Request-ID`` response header. The header is
  a *breadcrumb* for incident review; the header value is never
  trusted for security decisions.

* :class:`SecurityHeadersMiddleware` attaches baseline production
  security headers to every response without overwriting anything the
  route handler deliberately set: ``Strict-Transport-Security``,
  ``X-Content-Type-Options: nosniff``, ``X-Frame-Options: DENY``,
  ``Referrer-Policy: no-referrer``.

* :class:`fastapi.middleware.cors.CORSMiddleware` (Starlette native)
  handles cross-origin browser requests under deny-by-default.

Both custom middlewares are **pure ASGI** (``__call__(scope, receive,
send)`` pattern with a ``send`` wrapper), not ``BaseHTTPMiddleware``
subclasses. ``BaseHTTPMiddleware`` spawns a disjoint background task
to await ``call_next`` and re-emits the response separately — a known
limitation that can drop dynamic header mutations that an inner pure
ASGI middleware (CORS) makes inside a single ``send`` callback.
The pure ASGI pattern is the documented Starlette recommendation when
a middleware manipulates response headers dynamically.
"""

from __future__ import annotations

import contextvars
import uuid

import structlog
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.datastructures import MutableHeaders
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from orovi.config import Settings
from orovi.presentation.api.operations import RequestLimitsMiddleware

_request_id_var: contextvars.ContextVar[str | None] = contextvars.ContextVar(
    "request_id", default=None
)


def current_request_id() -> str | None:
    """Return the current request's correlation ID, if any.

    Useful from outside the request scope (background workers,
    scheduled tasks) — returns ``None`` in those contexts.
    """

    return _request_id_var.get()


def _validate_request_id(inbound: str | None) -> str | None:
    """Conservative validator for inbound ``X-Request-ID``.

    Accept only the smallest defensible shape: 8 to 64 hex
    characters. Anything else is dropped — a validated inbound ID is
    treated as a *hint* (operational breadcrumb), not as authority.
    """

    if inbound is None:
        return None
    if not 8 <= len(inbound) <= 64:
        return None
    lowered = inbound.lower()
    if not all(c in "0123456789abcdef" for c in lowered):
        return None
    return lowered


class CorrelationIdMiddleware:
    """Pure ASGI middleware: bind ``request_id`` per request + echo it.

    Sets a :class:`contextvars.ContextVar` *and* calls
    :func:`structlog.contextvars.bind_contextvars` so the production
    logger (configured with ``structlog.contextvars.merge_contextvars``
    in :func:`orovi.config.logging.configure_logging`) attaches
    ``request_id`` to every log line emitted inside the request scope.
    The contextvar and structlog binding are cleared in
    ``finally`` so values do not leak across concurrent requests
    handled on the same task.
    """

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":  # lifespan / websocket passes through
            await self.app(scope, receive, send)
            return

        headers = MutableHeaders(scope=scope)
        rid = _validate_request_id(headers.get("X-Request-ID")) or uuid.uuid4().hex
        token = _request_id_var.set(rid)
        structlog.contextvars.bind_contextvars(request_id=rid)

        async def send_with_request_id(message: Message) -> None:
            if message["type"] == "http.response.start":
                response_headers = MutableHeaders(scope=message)
                response_headers["X-Request-ID"] = rid
            await send(message)

        try:
            await self.app(scope, receive, send_with_request_id)
        finally:
            structlog.contextvars.unbind_contextvars("request_id")
            _request_id_var.reset(token)


class SecurityHeadersMiddleware:
    """Pure ASGI middleware: baseline production security headers.

    Uses ``MutableHeaders.setdefault`` so a route handler that
    deliberately sets a more specific value (for example
    ``X-Frame-Options: SAMEORIGIN`` on an opt-in embeddable page) is
    not clobbered.
    """

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":  # lifespan / websocket passes through
            await self.app(scope, receive, send)
            return

        async def send_with_security_headers(message: Message) -> None:
            if message["type"] == "http.response.start":
                response_headers = MutableHeaders(scope=message)
                response_headers.setdefault(
                    "Strict-Transport-Security",
                    "max-age=31536000; includeSubDomains",
                )
                response_headers.setdefault("X-Content-Type-Options", "nosniff")
                response_headers.setdefault("X-Frame-Options", "DENY")
                response_headers.setdefault("Referrer-Policy", "no-referrer")
            await send(message)

        await self.app(scope, receive, send_with_security_headers)


def install_security_middleware(app: FastAPI, settings: Settings) -> None:
    """Register the security middleware stack in the right order.

    Starlette / FastAPI executes middlewares in the reverse order of
    how they were added (LIFO). With four layers the secure ordering
    is:

    1. ``RequestLimitsMiddleware`` added FIRST → innermost. Bounds
       API/readiness requests before handlers can run.
    2. ``CORSMiddleware`` added NEXT. Handles ``OPTIONS``
       preflight and sticks CORS headers on every response.
    3. ``CorrelationIdMiddleware`` added NEXT. Binds the
       ``request_id`` contextvar early so the structlog
       ``merge_contextvars`` processor can attach it to every log
       line; echoes ``X-Request-ID`` on the response.
    4. ``SecurityHeadersMiddleware`` added LAST → outermost. Stamps
       baseline security headers (HSTS, ``X-Content-Type-Options``,
       ``X-Frame-Options``, ``Referrer-Policy``) at the end so they
       appear on the wire even when CORSMiddleware injects CORS
       headers onto the response.

    Secure default for CORS: ``allow_origins=settings.cors_allowed_origins``
    defaults to ``[]`` → no cross-origin browser access. Operators
    explicitly opt origins in via
    ``CORS_ALLOWED_ORIGINS=https://app.example.com,…``.
    """
    # CORS spec: allow_credentials=True is incompatible with a wildcard
    # origin ("*"). Starlette's CORSMiddleware raises at request time
    # if both are configured; we fail fast at install time so an
    # operator misconfiguration is caught before the first request.
    if "*" in settings.cors_allowed_origins:
        raise ValueError(
            "cors_allowed_origins must not contain '*' because "
            "allow_credentials=True is set (CORS spec: wildcard origin "
            "+ credentials is forbidden and browsers reject the "
            "combination). Set explicit origins in CORS_ALLOWED_ORIGINS, "
            "or drop credentials from the CORS layer entirely."
        )

    app.add_middleware(
        RequestLimitsMiddleware,
        max_body_bytes=settings.max_request_body_bytes,
        max_concurrent=settings.max_concurrent_requests,
        requests_per_minute=settings.requests_per_minute,
        burst=settings.request_burst,
        body_timeout_seconds=settings.request_body_timeout_seconds,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_allowed_origins,
        # All five mutating methods PLUS ``HEAD`` and the CORS
        # preflight verb. The list is explicit (not ``["*"]``) so
        # Starlette emits a precise ``Access-Control-Allow-Methods``
        # header on the preflight response. ``OPTIONS`` is what the
        # browser sends on cross-origin POST/PUT/PATCH/DELETE;
        # without it every mutating request fails preflight.
        allow_methods=["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "X-Request-ID"],
        allow_credentials=True,
    )
    app.add_middleware(CorrelationIdMiddleware)
    app.add_middleware(SecurityHeadersMiddleware)


__all__ = [
    "CorrelationIdMiddleware",
    "SecurityHeadersMiddleware",
    "current_request_id",
    "install_security_middleware",
]
