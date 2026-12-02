"""Integration tests for /api/v1/support (tickets + diagnostics)."""

from __future__ import annotations

import uuid


def test_create_ticket_requires_auth(client) -> None:
    response = client.post(
        "/api/v1/support/tickets", json={"subject": "hi", "message": "hello world"}
    )
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "missing_token"


def test_ticket_roundtrip(client, auth_headers) -> None:
    response = client.post(
        "/api/v1/support/tickets",
        headers=auth_headers,
        json={
            "subject": "Sync is stuck",
            "message": "Journal won't sync after the last update.",
            "category": "bug",
            "contact": "user@example.com",
        },
    )
    assert response.status_code == 200, response.text
    data = response.json()["data"]
    assert data["status"] == "open"
    assert data["subject"] == "Sync is stuck"
    assert data["contact"] == "user@example.com"
    ticket_id = data["id"]
    uuid.UUID(ticket_id)  # must be a real UUID

    listed = client.get("/api/v1/support/tickets", headers=auth_headers).json()["data"]
    assert any(t["id"] == ticket_id for t in listed)

    closed = client.patch(
        f"/api/v1/support/tickets/{ticket_id}/close", headers=auth_headers
    ).json()["data"]
    assert closed["status"] == "closed"
    assert closed["resolved_at"] is not None

    open_only = client.get(
        "/api/v1/support/tickets", headers=auth_headers, params={"status": "open"}
    ).json()["data"]
    assert all(t["status"] == "open" for t in open_only)
    assert all(t["id"] != ticket_id for t in open_only)


def test_close_missing_ticket_is_404(client, auth_headers) -> None:
    response = client.patch(f"/api/v1/support/tickets/{uuid.uuid4()}/close", headers=auth_headers)
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "ticket_not_found"


def test_blank_subject_is_rejected(client, auth_headers) -> None:
    response = client.post(
        "/api/v1/support/tickets",
        headers=auth_headers,
        json={"subject": "   ", "message": "hello world"},
    )
    assert response.status_code == 422


def test_invalid_status_filter_is_rejected(client, auth_headers) -> None:
    response = client.get(
        "/api/v1/support/tickets", headers=auth_headers, params={"status": "bogus"}
    )
    assert response.status_code == 422


def test_diagnostics_are_privacy_safe(client, auth_headers) -> None:
    response = client.get("/api/v1/support/diagnostics", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["orovi_env"] == "development"
    assert data["storage_backend"] == "local"
    assert data["database_driver"] == "sqlite"
    assert data["ai_default_model"]
    # Privacy contract: no free-text user content ever leaks here.
    for forbidden in ("message", "subject", "contact", "journal"):
        assert forbidden not in data
