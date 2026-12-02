"""Unit tests for the standard API response/error envelope."""

from __future__ import annotations

import json

from fastapi import status

from orovi.presentation.api.responses import fail, ok


def test_ok_wraps_payload_under_data() -> None:
    envelope = ok({"foo": 1, "bar": [1, 2, 3]})
    assert envelope == {"data": {"foo": 1, "bar": [1, 2, 3]}}


def test_ok_accepts_scalar_payload() -> None:
    assert ok("hello") == {"data": "hello"}
    assert ok(42) == {"data": 42}


def test_fail_returns_json_response_with_error_envelope() -> None:
    response = fail("invalid_token", "Authorization header must be a Bearer token")

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    body = json.loads(response.body)
    assert body == {
        "error": {
            "code": "invalid_token",
            "message": "Authorization header must be a Bearer token",
            "details": None,
        }
    }


def test_fail_honours_explicit_status() -> None:
    response = fail("not_found", "Task not found", http_status=status.HTTP_404_NOT_FOUND)
    assert response.status_code == status.HTTP_404_NOT_FOUND


def test_fail_carries_details() -> None:
    response = fail("validation_error", "bad", details={"field": "title"})

    body = json.loads(response.body)
    assert body["error"]["details"] == {"field": "title"}
