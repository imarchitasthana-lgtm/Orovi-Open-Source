"""Phase 4 production hardening — middleware unit tests.

Verifies:

* Baseline security headers attach on every response.
* ``X-Request-ID`` is generated when absent, echoed when valid hex,
  replaced when inbound fails validation.
* The correlation ID is bound to a contextvar so route handlers
  (and log lines via structlog ``merge_contextvars``) see it.
* CORS deny-by-default applies when ``Settings.cors_allowed_origins``
  is empty; configured origins receive the ``Access-Control-Allow-Origin``
  echo when present.
"""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.testclient import TestClient

from orovi.presentation.api.middleware import (
    CorrelationIdMiddleware,
    SecurityHeadersMiddleware,
    current_request_id,
    install_security_middleware,
)

DEFAULT_MIDDLEWARE: tuple[type, ...] = (
    SecurityHeadersMiddleware,
    CorrelationIdMiddleware,
)


def _build_app(
    middleware_order: tuple[type, ...] = DEFAULT_MIDDLEWARE,
) -> FastAPI:
    """Build a minimal app with the security middleware installed."""

    app = FastAPI()

    @app.get("/ping")
    async def _ping() -> dict[str, object | None]:
        return {"rid": current_request_id()}

    for cls in reversed(middleware_order):
        app.add_middleware(cls)
    return app


# ---------------------------------------------------------------------
# Security headers
# ---------------------------------------------------------------------


def test_security_headers_attach_on_every_response() -> None:
    """Production launches need baseline security headers on every response."""

    with TestClient(_build_app()) as client:
        response = client.get("/ping")
    assert response.headers["Strict-Transport-Security"] == "max-age=31536000; includeSubDomains"
    assert response.headers["X-Content-Type-Options"] == "nosniff"
    assert response.headers["X-Frame-Options"] == "DENY"
    assert response.headers["Referrer-Policy"] == "no-referrer"


def test_security_headers_handler_can_override_when_deliberate() -> None:
    """A handler that sets ``X-Frame-Options`` deliberately wins over the
    default; ``setdefault`` means the middleware is non-destructive.

    Today ``X-Frame-Options`` is always ``DENY`` (the safe default for
    an API-only hub). The override path exists so a future parent portal
    route that wants iframe embedding can opt in without a middleware
    change.
    """

    app = FastAPI()

    @app.get("/embed")
    async def _embed() -> dict[str, str]:
        from starlette.responses import JSONResponse

        return JSONResponse({"ok": True}, headers={"X-Frame-Options": "SAMEORIGIN"})

    for cls in (SecurityHeadersMiddleware, CorrelationIdMiddleware):
        app.add_middleware(cls)

    with TestClient(app) as client:
        response = client.get("/embed")
    assert response.headers["X-Frame-Options"] == "SAMEORIGIN"
    assert response.headers["X-Content-Type-Options"] == "nosniff"
    assert response.headers["Strict-Transport-Security"] == "max-age=31536000; includeSubDomains"


# ---------------------------------------------------------------------
# Correlation ID
# ---------------------------------------------------------------------


def test_correlation_id_generated_when_missing() -> None:
    """No inbound ``X-Request-ID`` → UUID4 hex (32 chars)."""

    with TestClient(_build_app()) as client:
        response = client.get("/ping")
    rid = response.headers["X-Request-ID"]
    assert len(rid) == 32
    assert all(c in "0123456789abcdef" for c in rid)
    assert response.json() == {"rid": rid}


def test_correlation_id_echoed_when_valid_hex() -> None:
    with TestClient(_build_app()) as client:
        response = client.get("/ping", headers={"X-Request-ID": "abcdef0123456789"})
    assert response.headers["X-Request-ID"] == "abcdef0123456789"
    assert response.json() == {"rid": "abcdef0123456789"}


def test_correlation_id_replaced_when_invalid() -> None:
    invalid_values = [
        "<script>alert(1)</script>",
        "with space",
        "",
        "x" * 200,
        "G" * 16,
    ]
    for bad in invalid_values:
        with TestClient(_build_app()) as client:
            response = client.get("/ping", headers={"X-Request-ID": bad})
        rid = response.headers["X-Request-ID"]
        assert rid != bad, f"bad inbound 'X-Request-ID' {bad!r} was echoed verbatim"
        assert len(rid) == 32
        assert all(c in "0123456789abcdef" for c in rid)


def test_correlation_id_resets_outside_request_scope() -> None:
    """After a request finishes the contextvar must not leak the
    correlation ID to subsequent unrelated requests on the same
    worker / task."""

    with TestClient(_build_app()) as client:
        client.get("/ping")
        assert current_request_id() is None


# ---------------------------------------------------------------------
# CORS (deny-by-default; opt-in via Settings.cors_allowed_origins)
# ---------------------------------------------------------------------


def test_cors_denied_by_default_when_no_origins_configured() -> None:
    """``CORS_ALLOWED_ORIGINS`` defaults to ``[]`` so ``CORSMiddleware``
    emits no ``Access-Control-Allow-Origin`` header — browser clients
    are blocked from cross-origin requests against the hub by default.
    """

    from orovi.config import Settings

    app = FastAPI()

    @app.get("/ping")
    async def _ping() -> dict[str, str]:
        return {"ok": "ok"}

    install_security_middleware(app, settings=Settings())
    with TestClient(app) as client:
        response = client.get("/ping", headers={"Origin": "https://example.com"})
    header_names = {h.lower() for h in response.headers}
    assert "access-control-allow-origin" not in header_names


def test_cors_allows_configured_origin() -> None:
    """An explicitly configured ``CORS_ALLOWED_ORIGINS`` origin receives
    the ``Access-Control-Allow-Origin`` echo + credentials allow.
    """

    from orovi.config import Settings

    app = FastAPI()

    @app.get("/ping")
    async def _ping() -> dict[str, str]:
        return {"ok": "ok"}

    install_security_middleware(
        app,
        settings=Settings(cors_allowed_origins=["https://example.com"]),
    )
    with TestClient(app) as client:
        response = client.get("/ping", headers={"Origin": "https://example.com"})
    assert response.headers.get("access-control-allow-origin") == "https://example.com"
    assert response.headers.get("access-control-allow-credentials") == "true"


def test_cors_rejects_wildcard_origin_with_credentials() -> None:
    """``cors_allowed_origins=["*"]`` would be a CORS-spec violation
    when paired with ``allow_credentials=True`` (browsers reject and
    Starlette would raise ``AssertionError`` at the first request).

    The install guard fails fast at ``create_app()`` time so an operator
    misconfiguration cannot reach the runtime.
    """

    import pytest

    from orovi.config import Settings

    app = FastAPI()

    with pytest.raises(ValueError, match=r"cors_allowed_origins must not contain"):
        install_security_middleware(
            app,
            settings=Settings(cors_allowed_origins=["*"]),
        )


# ---------------------------------------------------------------------
# Correlation ID end-to-end: structlog merge_contextvars must surface
# request_id on every log line emitted inside the request scope.
# ---------------------------------------------------------------------


def test_correlation_id_appears_in_structlog_output() -> None:
    """Regression pin: ``orovi.config.logging.configure_logging``
    adds ``structlog.contextvars.merge_contextvars`` so per-request
    ``request_id`` shows up on every log line emitted inside the
    middleware scope. Without this processor the value is invisible to
    incident review tools.
    """

    import io
    import json
    import logging as stdlogging

    from orovi.config import configure_logging, get_logger
    from orovi.presentation.api.middleware import CorrelationIdMiddleware

    # Capture stdlib root handler output (structlog writes through stdlib).
    # Use addHandler + removeHandler instead of replacing ``root.handlers``
    # so pytest's caplog / other capture plugins attached to the same
    # root logger are not disturbed for the duration of this test.
    stream = io.StringIO()
    handler = stdlogging.StreamHandler(stream)
    handler.setFormatter(stdlogging.Formatter("%(message)s"))
    root = stdlogging.getLogger()
    root.addHandler(handler)
    saved_level = root.level
    root.setLevel(stdlogging.INFO)
    try:
        configure_logging("info")
        log = get_logger("phase4.test.correlation")

        app = FastAPI()

        @app.get("/log")
        async def _log() -> dict[str, str]:
            log.info("inside_request_scope")
            return {"ok": "ok"}

        app.add_middleware(CorrelationIdMiddleware)

        with TestClient(app) as client:
            client.get("/log", headers={"X-Request-ID": "deadbeefdeadbeef"})

    finally:
        root.setLevel(saved_level)
        root.removeHandler(handler)

    payload_lines = [
        json.loads(line) for line in stream.getvalue().splitlines() if line.strip().startswith("{")
    ]
    matching = [p for p in payload_lines if p.get("event") == "inside_request_scope"]
    assert matching, f"expected at least one log line; got: {stream.getvalue()!r}"
    assert all(p.get("request_id") == "deadbeefdeadbeef" for p in matching), (
        f"expected request_id=deadbeefdeadbeef on every 'inside_request_scope' line; "
        f"got: {matching!r}"
    )
