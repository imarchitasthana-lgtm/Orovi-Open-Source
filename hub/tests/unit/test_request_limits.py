"""Real ASGI requests exercise bounded uploads, overload and telemetry privacy."""

import asyncio

import httpx
import pytest
import structlog
from fastapi import FastAPI, Request
from fastapi.testclient import TestClient
from structlog.testing import capture_logs

from orovi.presentation.api import operations
from orovi.presentation.api.operations import RequestLimitsMiddleware


def build(**limits):
    app = FastAPI()
    calls = []

    @app.post("/api/v1/echo")
    async def echo(request: Request):
        calls.append(1)
        return {"body": (await request.body()).decode()}

    @app.get("/health/live")
    async def live():
        return {"alive": True}

    app.add_middleware(RequestLimitsMiddleware, **limits)
    return app, calls


def test_body_limit_prevents_handler_from_running():
    app, calls = build(max_body_bytes=4)
    with TestClient(app) as client:
        result = client.post("/api/v1/echo", content="12345")
        assert result.status_code == 413
        assert result.headers["cache-control"] == "no-store"
        assert not calls
        assert client.post("/api/v1/echo", content="1234").json() == {"body": "1234"}


@pytest.mark.asyncio
async def test_chunked_upload_cannot_bypass_size_limit():
    app, calls = build(max_body_bytes=4)

    async def chunks():
        yield b"123"
        yield b"456"

    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app), base_url="http://test"
    ) as client:
        assert (await client.post("/api/v1/echo", content=chunks())).status_code == 413
        assert not calls


def test_rate_limit_keeps_probes_available():
    app, _ = build(burst=1, requests_per_minute=1)
    with TestClient(app) as client:
        assert client.post("/api/v1/echo", content="a").status_code == 200
        result = client.post("/api/v1/echo", content="b")
        assert result.status_code == 429
        assert int(result.headers["retry-after"]) > 0
        assert client.get("/health/live").status_code == 200


@pytest.mark.asyncio
async def test_overload_fails_fast_and_cancellation_releases_capacity():
    entered = asyncio.Event()
    release = asyncio.Event()
    app, _ = build(max_concurrent=1)

    @app.get("/api/v1/slow")
    async def slow():
        entered.set()
        await release.wait()
        return {"ok": True}

    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app), base_url="http://test"
    ) as client:
        pending = asyncio.create_task(client.get("/api/v1/slow"))
        await entered.wait()
        result = await client.post("/api/v1/echo", content="a")
        assert result.status_code == 503
        assert result.headers["retry-after"] == "1"
        pending.cancel()
        with pytest.raises(asyncio.CancelledError):
            await pending
        assert (await client.post("/api/v1/echo", content="a")).status_code == 200


@pytest.mark.asyncio
async def test_slow_body_is_bounded_before_handler_runs():
    app, calls = build(body_timeout_seconds=0.01)

    async def chunks():
        yield b"a"
        await asyncio.sleep(1)
        yield b"b"

    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app), base_url="http://test"
    ) as client:
        assert (await client.post("/api/v1/echo", content=chunks())).status_code == 408
        assert not calls


def test_telemetry_uses_template_without_private_content(monkeypatch):
    app = FastAPI()

    @app.get("/api/v1/tasks/{task_id}")
    async def task(task_id: str):
        return {"id": task_id}

    app.add_middleware(RequestLimitsMiddleware)
    with capture_logs() as logs, TestClient(app) as client:
        monkeypatch.setattr(operations, "logger", structlog.get_logger(__name__))
        client.get(
            "/api/v1/tasks/private-id?secret=private-query",
            headers={"Authorization": "Bearer private-token"},
        )
    events = [event for event in logs if event["event"] == "http_request_completed"]
    assert events[0]["route"] == "/api/v1/tasks/{task_id}"
    assert events[0]["status"] == 200
    assert events[0]["duration_ms"] >= 0
    assert "private-" not in str(events)


def test_expensive_readiness_is_not_a_rate_limit_bypass():
    app, _ = build(burst=1, requests_per_minute=1)

    @app.get("/health/readiness")
    async def readiness():
        return {"ready": True}

    with TestClient(app) as client:
        assert client.get("/health/readiness").status_code == 200
        assert client.get("/health/readiness").status_code == 429
        assert client.get("/health/live").status_code == 200
