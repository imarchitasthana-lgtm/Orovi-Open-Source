"""Tests for the standard API response/error envelope handlers.

Verifies that the FastAPI application consistently emits the
``{"data": ...}`` / ``{"error": {"code", "message", "details"}}``
contract claimed in ``docs/API.md``. Catches regressions where a new
handler or middleware accidentally emits ``{"detail": ...}`` or any
other off-contract shape.
"""

from __future__ import annotations

import pytest
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
from pydantic import BaseModel, Field

import orovi.presentation.api.responses as responses


@pytest.fixture
def app() -> FastAPI:
    """Build a tiny FastAPI app with the envelope handlers installed."""

    app = FastAPI()
    responses.install_exception_handlers(app)

    @app.get("/ok")
    def ok_endpoint() -> dict[str, object]:
        return responses.ok({"hello": "world"})

    @app.get("/string-error")
    def string_error_endpoint() -> None:
        raise HTTPException(status_code=418, detail="Tea, Earl Grey, hot")

    @app.get("/structured-error")
    def structured_error_endpoint() -> None:
        raise HTTPException(
            status_code=409,
            detail={"code": "conflict", "message": "version mismatch", "details": {"v": 1}},
        )

    class Item(BaseModel):
        title: str = Field(..., min_length=1)

    @app.post("/validate")
    def validate_endpoint(item: Item) -> dict[str, object]:
        return responses.ok(item.model_dump())

    @app.get("/boom")
    def boom_endpoint() -> None:
        raise RuntimeError("this should never reach the client")

    return app


def test_success_envelope_shape(app: FastAPI) -> None:
    client = TestClient(app)
    response = client.get("/ok")
    assert response.status_code == 200
    assert response.json() == {"data": {"hello": "world"}}


def test_http_exception_with_string_detail_renders_envelope(
    app: FastAPI,
) -> None:
    client = TestClient(app)
    response = client.get("/string-error")
    assert response.status_code == 418
    body = response.json()
    assert "error" in body
    assert body["error"]["code"] == "http_error"
    assert body["error"]["message"] == "Tea, Earl Grey, hot"
    assert body["error"]["details"] is None


def test_http_exception_with_structured_detail_preserves_codes(
    app: FastAPI,
) -> None:
    client = TestClient(app)
    response = client.get("/structured-error")
    assert response.status_code == 409
    body = response.json()
    assert body["error"] == {
        "code": "conflict",
        "message": "version mismatch",
        "details": {"v": 1},
    }


def test_validation_error_renders_envelope(app: FastAPI) -> None:
    client = TestClient(app)
    response = client.post("/validate", json={"title": ""})  # too short
    assert response.status_code == 422
    body = response.json()
    assert body["error"]["code"] == "validation_error"
    assert isinstance(body["error"]["details"], list)
    assert len(body["error"]["details"]) >= 1


def test_unhandled_exception_renders_envelope_without_traceback(
    app: FastAPI,
) -> None:
    client = TestClient(app, raise_server_exceptions=False)
    response = client.get("/boom")
    assert response.status_code == 500
    body = response.json()
    assert body["error"]["code"] == "internal_error"
    # Stack traces must never leak to the client.
    raw = response.text
    assert "RuntimeError" not in raw
    assert "this should never reach the client" not in raw
    assert body["error"]["details"] is None


def test_no_response_ever_emits_legacy_detail_shape(app: FastAPI) -> None:
    """Regression: no handler may regress to ``{\"detail\": ...}``."""

    client = TestClient(app, raise_server_exceptions=False)

    # Routes exercised via GET.
    get_paths = ("/ok", "/string-error", "/structured-error", "/boom")
    for path in get_paths:
        response = client.get(path)
        _assert_envelope_only(path, response)

    # POST /validate triggers the validation-envelope path.
    response = client.post("/validate", json={"title": ""})
    _assert_envelope_only("/validate", response)


def _assert_envelope_only(path: str, response: object) -> None:
    """A response must carry ``data`` OR ``error`` — never a bare ``detail``."""

    body = getattr(response, "json", lambda: {})()
    if not body:
        return
    if "error" in body:
        assert "detail" not in body, f"{path} leaked legacy detail shape: {body}"
    else:
        assert "data" in body, f"{path} is off-contract: {body}"
        assert "detail" not in body
