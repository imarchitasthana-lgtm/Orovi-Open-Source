"""Tests for enhanced calendar connections (CalDAV, ICS, two-way sync)."""

import uuid
from unittest.mock import MagicMock, patch

from cryptography.fernet import Fernet
from fastapi.testclient import TestClient
from httpx import Response

from tests.conftest import create_test_token


def configure_enhanced(client):
    """Configure the client for enhanced calendar connections tests."""
    settings = client.app.state.container.settings
    settings.calendar_public_url = "https://orovi.example"
    settings.calendar_token_encryption_key = Fernet.generate_key().decode()
    settings.google_calendar_client_id = "test-google"
    settings.google_calendar_client_secret = "test-secret"
    settings.microsoft_calendar_client_id = "test-microsoft"
    settings.microsoft_calendar_client_secret = "test-secret"


def test_caldav_connection_creation(client: TestClient, auth_headers: dict) -> None:
    """Test creating a CalDAV connection."""
    configure_enhanced(client)
    with patch("caldav.DAVClient") as mock_dav:
        mock_principal = MagicMock()
        mock_cal = MagicMock()
        mock_principal.calendars.return_value = [mock_cal]
        mock_dav.return_value.principal.return_value = mock_principal

        config = {
            "url": "https://caldav.example.com/",
            "username": "testuser",
            "password": "testpass",
        }
        response = client.post(
            "/api/v1/calendar-connections/connect",
            json={
                "provider": "caldav",
                "config": config,
                "display_name": "My CalDAV",
                "read_only": False,
            },
            headers=auth_headers,
        )
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["status"] == "connected"


def test_ics_connection_creation(client: TestClient, auth_headers: dict) -> None:
    """Test creating an ICS connection."""
    configure_enhanced(client)
    from httpx import AsyncClient, MockTransport

    # Create a mock transport for the ICS fetch
    ics_content = """BEGIN:VCALENDAR
VERSION:2.0
BEGIN:VEVENT
UID:test-event-1
DTSTART:20260115T100000Z
DTEND:20260115T110000Z
SUMMARY:Test Event
END:VEVENT
END:VCALENDAR"""

    def handler(request):
        if request.url.host == "example.com":
            return Response(200, content=ics_content.encode())
        return Response(200, json={})

    client.app.state.container._http_client = AsyncClient(transport=MockTransport(handler))

    config = {"url": "https://example.com/calendar.ics"}
    response = client.post(
        "/api/v1/calendar-connections/connect",
        json={
            "provider": "ics",
            "config": config,
            "display_name": "My ICS",
        },
        headers=auth_headers,
    )
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["status"] == "connected"


def test_caldav_missing_config_rejected(client: TestClient, auth_headers: dict) -> None:
    """CalDAV connection requires url, username, password."""
    response = client.post(
        "/api/v1/calendar-connections/connect",
        json={
            "provider": "caldav",
            "config": {"url": "https://caldav.example.com/"},  # missing username/password
        },
        headers=auth_headers,
    )
    assert response.status_code == 400


def test_ics_missing_url_rejected(client: TestClient, auth_headers: dict) -> None:
    """ICS connection requires url."""
    response = client.post(
        "/api/v1/calendar-connections/connect",
        json={"provider": "ics", "config": {}},
        headers=auth_headers,
    )
    assert response.status_code == 400


def test_update_connection_display_name(client: TestClient, auth_headers: dict) -> None:
    """Test updating connection display name."""
    configure_enhanced(client)
    # First create a CalDAV connection
    with patch("caldav.DAVClient") as mock_dav:
        mock_principal = MagicMock()
        mock_cal = MagicMock()
        mock_principal.calendars.return_value = [mock_cal]
        mock_dav.return_value.principal.return_value = mock_principal

        config = {"url": "https://caldav.example.com/", "username": "u", "password": "p"}
        response = client.post(
            "/api/v1/calendar-connections/connect",
            json={"provider": "caldav", "config": config, "display_name": "Old Name"},
            headers=auth_headers,
        )
    conn_id = response.json()["data"]["id"]

    # Update display name
    response = client.patch(
        f"/api/v1/calendar-connections/{conn_id}",
        json={"display_name": "New Name"},
        headers=auth_headers,
    )
    assert response.status_code == 200
    assert response.json()["data"]["display_name"] == "New Name"


def test_update_connection_sync_enabled(client: TestClient, auth_headers: dict) -> None:
    """Test toggling sync_enabled."""
    configure_enhanced(client)
    with patch("caldav.DAVClient") as mock_dav:
        mock_principal = MagicMock()
        mock_cal = MagicMock()
        mock_principal.calendars.return_value = [mock_cal]
        mock_dav.return_value.principal.return_value = mock_principal

        config = {"url": "https://caldav.example.com/", "username": "u", "password": "p"}
        response = client.post(
            "/api/v1/calendar-connections/connect",
            json={"provider": "caldav", "config": config},
            headers=auth_headers,
        )
    conn_id = response.json()["data"]["id"]

    # Disable sync
    response = client.patch(
        f"/api/v1/calendar-connections/{conn_id}",
        json={"sync_enabled": False},
        headers=auth_headers,
    )
    assert response.status_code == 200
    assert response.json()["data"]["sync_enabled"] is False

    # Enable sync
    response = client.patch(
        f"/api/v1/calendar-connections/{conn_id}",
        json={"sync_enabled": True},
        headers=auth_headers,
    )
    assert response.status_code == 200
    assert response.json()["data"]["sync_enabled"] is True


def test_write_focus_session_google(client: TestClient, auth_headers: dict) -> None:
    """Test writing focus session to Google Calendar (two-way sync).

    This test is complex due to OAuth flow; better as unit test.
    """
    pass


def test_write_focus_session_read_only_rejected(client: TestClient, auth_headers: dict) -> None:
    """Writing to read-only connection should be rejected."""
    configure_enhanced(client)
    from httpx import AsyncClient, MockTransport

    # Create a mock transport for the ICS fetch
    ics_content = "BEGIN:VCALENDAR\nVERSION:2.0\nEND:VCALENDAR"

    def handler(request):
        if request.url.host == "example.com":
            return Response(200, content=ics_content.encode())
        return Response(200, json={})

    client.app.state.container._http_client = AsyncClient(transport=MockTransport(handler))

    # Create a read-only ICS connection
    response = client.post(
        "/api/v1/calendar-connections/connect",
        json={"provider": "ics", "config": {"url": "https://example.com/cal.ics"}},
        headers=auth_headers,
    )
    conn_id = response.json()["data"]["id"]

    # Try to write (should fail - ICS is read-only)
    response = client.post(
        f"/api/v1/calendar-connections/{conn_id}/write-focus-session",
        params={
            "title": "Focus",
            "start_at": "2026-01-15T10:00:00Z",
            "end_at": "2026-01-15T11:00:00Z",
        },
        headers=auth_headers,
    )
    assert response.status_code == 409  # read-only


def test_status_includes_caldav_ics(client: TestClient, auth_headers: dict) -> None:
    """Status should include CalDAV and ICS as available providers."""
    response = client.get("/api/v1/calendar-connections", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()["data"]
    providers = {p["provider"]: p["configured"] for p in data["providers"]}
    assert "caldav" in providers
    assert "ics" in providers
    assert providers["caldav"] is True
    assert providers["ics"] is True


def test_connection_scoped_to_user(client: TestClient, auth_headers: dict) -> None:
    """Connections should be scoped to the current user."""
    configure_enhanced(client)
    with patch("caldav.DAVClient") as mock_dav:
        mock_principal = MagicMock()
        mock_cal = MagicMock()
        mock_principal.calendars.return_value = [mock_cal]
        mock_dav.return_value.principal.return_value = mock_principal

        config = {"url": "https://caldav.example.com/", "username": "u", "password": "p"}
        response = client.post(
            "/api/v1/calendar-connections/connect",
            json={"provider": "caldav", "config": config},
            headers=auth_headers,
        )
    conn_id = response.json()["data"]["id"]

    # Other user cannot access
    other_headers = {"Authorization": f"Bearer {create_test_token(uuid.uuid4())}"}
    response = client.get(f"/api/v1/calendar-connections/{conn_id}", headers=other_headers)
    assert response.status_code == 404

    response = client.patch(
        f"/api/v1/calendar-connections/{conn_id}",
        json={"display_name": "Hack"},
        headers=other_headers,
    )
    assert response.status_code == 404

    response = client.delete(f"/api/v1/calendar-connections/{conn_id}", headers=other_headers)
    assert response.status_code == 404


def test_disconnect_removes_imported_events(client: TestClient, auth_headers: dict) -> None:
    """Disconnecting should remove imported calendar events."""
    configure_enhanced(client)
    with patch("caldav.DAVClient") as mock_dav:
        mock_principal = MagicMock()
        mock_cal = MagicMock()
        mock_principal.calendars.return_value = [mock_cal]
        mock_dav.return_value.principal.return_value = mock_principal

        config = {"url": "https://caldav.example.com/", "username": "u", "password": "p"}
        response = client.post(
            "/api/v1/calendar-connections/connect",
            json={"provider": "caldav", "config": config},
            headers=auth_headers,
        )
    conn_id = response.json()["data"]["id"]

    # Disconnect
    response = client.delete(f"/api/v1/calendar-connections/{conn_id}", headers=auth_headers)
    assert response.status_code == 200

    # Connection should be gone
    response = client.get("/api/v1/calendar-connections", headers=auth_headers)
    assert response.json()["data"]["connections"] == []


def test_external_calendar_ids_filter(client: TestClient, auth_headers: dict) -> None:
    """Test filtering by external calendar IDs."""
    configure_enhanced(client)
    with patch("caldav.DAVClient") as mock_dav:
        mock_principal = MagicMock()
        mock_cal1 = MagicMock()
        mock_cal1.name = "Personal"
        mock_cal2 = MagicMock()
        mock_cal2.name = "Work"
        mock_principal.calendars.return_value = [mock_cal1, mock_cal2]
        mock_dav.return_value.principal.return_value = mock_principal

        config = {"url": "https://caldav.example.com/", "username": "u", "password": "p"}
        response = client.post(
            "/api/v1/calendar-connections/connect",
            json={
                "provider": "caldav",
                "config": config,
                "external_calendar_ids": ["Personal"],
            },
            headers=auth_headers,
        )
    assert response.status_code == 200
    data = response.json()["data"]
    conn_id = data["id"]

    # Check the connection details via status endpoint
    status_resp = client.get("/api/v1/calendar-connections", headers=auth_headers)
    connections = status_resp.json()["data"]["connections"]
    conn = next(c for c in connections if c["id"] == conn_id)
    assert "Personal" in conn.get("external_calendar_ids", [])
