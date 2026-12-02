"""Bounded per-process admission and privacy-safe request telemetry.

These limits protect one worker, not an entire distributed deployment.
Fleet-wide abuse controls still belong at the gateway.
"""

from __future__ import annotations

import asyncio
import math
import time

import structlog
from starlette.datastructures import Headers, MutableHeaders
from starlette.responses import JSONResponse
from starlette.types import ASGIApp, Message, Receive, Scope, Send

logger = structlog.get_logger(__name__)


class RequestLimitsMiddleware:
    def __init__(
        self,
        app: ASGIApp,
        max_body_bytes: int = 2_097_152,
        max_concurrent: int = 32,
        requests_per_minute: int = 600,
        burst: int = 120,
        body_timeout_seconds: float = 10.0,
    ) -> None:
        self.app = app
        self.max_body_bytes = max_body_bytes
        self.max_concurrent = max_concurrent
        self.rate = requests_per_minute / 60
        self.burst = burst
        self.tokens = float(burst)
        self.updated_at = time.monotonic()
        self.active = 0
        self.body_timeout_seconds = body_timeout_seconds

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        started = time.monotonic()
        status = 500

        async def observed_send(message: Message) -> None:
            nonlocal status
            if message["type"] == "http.response.start":
                status = message["status"]
                if scope["path"].startswith(("/api/", "/health")):
                    MutableHeaders(scope=message)["Cache-Control"] = "no-store"
            await send(message)

        async def reject(code: int, name: str, message: str, retry: int | None = None) -> None:
            headers = {"Retry-After": str(retry)} if retry is not None else None
            await JSONResponse(
                {"error": {"code": name, "message": message}},
                status_code=code,
                headers=headers,
            )(scope, receive, observed_send)

        admitted = False
        try:
            # Keep liveness cheap and available. Readiness performs storage I/O,
            # so it shares the limits instead of becoming an overload bypass.
            if not scope["path"].startswith("/api/v1/") and scope["path"] not in {
                "/health/readiness",
                "/health/entry",
            }:
                await self.app(scope, receive, observed_send)
                return
            now = time.monotonic()
            self.tokens = min(self.burst, self.tokens + (now - self.updated_at) * self.rate)
            self.updated_at = now
            if self.tokens < 1:
                await reject(
                    429,
                    "rate_limited",
                    "Too many requests. Try again shortly.",
                    max(1, math.ceil((1 - self.tokens) / self.rate)),
                )
                return
            self.tokens -= 1
            if self.active >= self.max_concurrent:
                await reject(503, "server_busy", "Server is busy. Try again shortly.", 1)
                return
            # No await between the capacity check and increment: one ASGI event loop.
            self.active += 1
            admitted = True
            lengths = Headers(scope=scope).getlist("content-length")
            if lengths:
                if len(lengths) != 1 or not lengths[0].isascii() or not lengths[0].isdigit():
                    await reject(400, "invalid_content_length", "Invalid request length.")
                    return
                if len(lengths[0]) > 20 or int(lengths[0]) > self.max_body_bytes:
                    await reject(413, "request_too_large", "Request exceeds the size limit.")
                    return
            # Buffer only up to the configured ceiling before any handler can mutate data.
            body = bytearray()
            try:
                async with asyncio.timeout(self.body_timeout_seconds):
                    while True:
                        message = await receive()
                        if message["type"] == "http.disconnect":
                            status = 499
                            return
                        chunk = message.get("body", b"")
                        if len(body) + len(chunk) > self.max_body_bytes:
                            await reject(
                                413, "request_too_large", "Request exceeds the size limit."
                            )
                            return
                        body.extend(chunk)
                        if not message.get("more_body", False):
                            break
            except TimeoutError:
                await reject(408, "request_timeout", "Request body took too long.")
                return
            delivered = False

            async def replay() -> Message:
                nonlocal delivered
                if not delivered:
                    delivered = True
                    return {"type": "http.request", "body": bytes(body), "more_body": False}
                return await receive()

            await self.app(scope, replay, observed_send)
        finally:
            if admitted:
                self.active -= 1
            route = scope.get("route")
            # Never record raw URLs, query strings, headers, IDs, or request bodies.
            logger.info(
                "http_request_completed",
                method=scope["method"],
                route=getattr(route, "path", "<unmatched>"),
                status=status,
                duration_ms=round((time.monotonic() - started) * 1000, 2),
            )
