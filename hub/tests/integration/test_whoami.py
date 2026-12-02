"""Integration tests for /auth/me and /auth/device-register.

These tests cover the device-token login flow end-to-end:

1. User authenticates with a Supabase JWT (conftest emits a fake one).
2. User calls /device-register, receives a hub_token.
3. /auth/me is callable with EITHER the Supabase JWT or the hub_token
   and returns a Principal-shaped payload in the standard envelope.
4. Errors from the auth flow are emitted in the standard failure
   envelope ({"error": {...}}), never the FastAPI default {"detail": ...}.
"""

from __future__ import annotations

import uuid
from datetime import UTC, datetime, timedelta

import jwt
from fastapi.testclient import TestClient

from orovi.infrastructure.security.tokens import HubTokenManager


def _supabase_headers(user_id: uuid.UUID, email: str = "test@example.com") -> dict[str, str]:
    now = datetime.now(UTC)
    token = jwt.encode(
        {
            "sub": str(user_id),
            "email": email,
            "role": "authenticated",
            "aud": "authenticated",
            "iat": now,
            "exp": now + timedelta(hours=1),
        },
        "test-supabase-secret",
        algorithm="HS256",
    )
    return {"Authorization": f"Bearer {token}"}


def test_me_with_supabase_token_returns_user_principal(
    client: TestClient,
) -> None:
    user_id = uuid.uuid4()
    response = client.get("/api/v1/auth/me", headers=_supabase_headers(user_id))
    assert response.status_code == 200

    body = response.json()
    assert "data" in body
    assert "error" not in body
    assert body["data"]["kind"] == "user"
    assert body["data"]["profile_id"] == str(user_id)
    # Supabase tokens do not populate the household claim by default,
    # so the principal returns None for it here. The hub token path
    # covers the populated case.
    assert "device_id" not in body["data"]


def test_me_without_token_returns_structured_error_envelope(
    client: TestClient,
) -> None:
    response = client.get("/api/v1/auth/me")
    assert response.status_code == 401

    body = response.json()
    assert "error" in body
    assert body["error"]["code"] == "missing_token"
    # Body must NOT carry the FastAPI default `detail` shape.
    assert "detail" not in body


def test_me_with_bogus_token_returns_structured_error_envelope(
    client: TestClient,
) -> None:
    response = client.get("/api/v1/auth/me", headers={"Authorization": "Bearer this-is-not-a-jwt"})
    assert response.status_code == 401

    body = response.json()
    assert body["error"]["code"] == "invalid_token"


def test_me_with_bad_scheme_returns_structured_error_envelope(
    client: TestClient,
) -> None:
    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Basic dXNlcjpwYXNz"},
    )
    assert response.status_code == 401

    body = response.json()
    assert body["error"]["code"] == "invalid_token"


def test_device_register_returns_envelope_with_hub_token(
    client: TestClient,
) -> None:
    user_id = uuid.uuid4()
    response = client.post(
        "/api/v1/auth/device-register",
        headers=_supabase_headers(user_id),
        json={"name": "Bedroom Tablet", "platform": "tablet"},
    )
    assert response.status_code == 201

    body = response.json()
    assert "data" in body
    assert "device_id" in body["data"]
    assert "hub_token" in body["data"]
    # Hub token is a non-empty string.
    assert isinstance(body["data"]["hub_token"], str)
    assert len(body["data"]["hub_token"]) > 0


def test_full_device_login_flow(client: TestClient) -> None:
    """The headline scenario: Supabase JWT → device-register → hub_token → /me."""

    user_id = uuid.uuid4()
    register = client.post(
        "/api/v1/auth/device-register",
        headers=_supabase_headers(user_id),
        json={"name": "Office Tablet", "platform": "tablet"},
    )
    assert register.status_code == 201
    hub_token = register.json()["data"]["hub_token"]

    me_response = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {hub_token}"})
    assert me_response.status_code == 200

    body = me_response.json()["data"]
    assert body["kind"] == "device"
    assert body["profile_id"] == str(user_id)
    assert body["device_name"] == "Office Tablet"
    assert body["device_platform"] == "tablet"


def test_hub_token_rejects_wrong_secret(client: TestClient) -> None:
    """A hub token forged with a different secret must return ``invalid_token``."""

    forged = HubTokenManager("wrong-hub-secret").create(
        uuid.uuid4(),
        uuid.uuid4(),
        device_name="Forged",
        device_platform="tablet",
    )
    response = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {forged}"})
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_token"
