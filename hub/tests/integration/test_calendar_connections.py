"""OAuth account binding, encryption, import updates, and credential isolation."""

import uuid
from urllib.parse import parse_qs, urlparse

from cryptography.fernet import Fernet
from httpx import AsyncClient, MockTransport, Response

from tests.conftest import create_test_token


def configure(client, handler):
    settings = client.app.state.container.settings
    settings.calendar_public_url = "https://orovi.example"
    settings.calendar_token_encryption_key = Fernet.generate_key().decode()
    settings.google_calendar_client_id = "test-google"
    settings.google_calendar_client_secret = "test-secret"
    settings.microsoft_calendar_client_id = "test-microsoft"
    settings.microsoft_calendar_client_secret = "test-secret"
    client.app.state.container._http_client = AsyncClient(transport=MockTransport(handler))


def test_unconfigured_connections_are_truthful(client, auth_headers):
    result = client.get("/api/v1/calendar-connections", headers=auth_headers)
    assert result.status_code == 200
    data = result.json()["data"]
    # Google and Microsoft should be unconfigured without OAuth credentials
    providers = {item["provider"]: item["configured"] for item in data["providers"]}
    assert providers["google"] is False
    assert providers["microsoft"] is False
    # CalDAV and ICS don't require pre-configuration
    assert providers["caldav"] is True
    assert providers["ics"] is True
    # Connecting Google without config should fail
    assert (
        client.post(
            "/api/v1/calendar-connections/connect",
            headers=auth_headers,
            json={"provider": "google"},
        ).status_code
        == 503
    )


def test_google_connect_sync_update_and_replay(client, auth_headers):
    events = [
        {
            "id": "external",
            "summary": "Real meeting",
            "start": {"dateTime": "2026-10-04T14:00:00Z"},
            "end": {"dateTime": "2026-10-04T15:00:00Z"},
        }
    ]

    def handler(request):
        if request.url.host == "oauth2.googleapis.com":
            return Response(
                200,
                json={
                    "access_token": "private-access",
                    "refresh_token": "private-refresh",
                    "expires_in": 3600,
                },
            )
        if request.url.host == "www.googleapis.com":
            return Response(200, json={"items": events})
        return Response(200, json={})

    configure(client, handler)
    connect = client.post(
        "/api/v1/calendar-connections/connect", headers=auth_headers, json={"provider": "google"}
    )
    assert connect.status_code == 200, connect.text
    state = parse_qs(urlparse(connect.json()["data"]["authorization_url"]).query)["state"][0]
    callback = "/api/v1/calendar-connections/callback/google"
    assert (
        client.get(
            callback, params={"state": state + "bad", "code": "test"}, follow_redirects=False
        ).status_code
        == 400
    )
    assert (
        client.get(
            callback, params={"state": state, "code": "test"}, follow_redirects=False
        ).status_code
        == 303
    )
    assert (
        client.get(
            callback, params={"state": state, "code": "test"}, follow_redirects=False
        ).status_code
        == 400
    )
    status = client.get("/api/v1/calendar-connections", headers=auth_headers)
    assert "private-access" not in status.text
    identity = status.json()["data"]["connections"][0]["id"]
    path = f"/api/v1/calendar-connections/{identity}/sync"
    stranger = {"Authorization": f"Bearer {create_test_token(uuid.uuid4())}"}
    assert client.post(path, headers=stranger).status_code == 404
    synced = client.post(path, headers=auth_headers)
    assert synced.status_code == 200, synced.text
    assert synced.json()["data"]["imported"] == 1
    first = client.get("/api/v1/calendar/events", headers=auth_headers).json()["data"][0]
    assert first["source"] == "google"
    assert client.post(path, headers=auth_headers).json()["data"]["imported"] == 1
    assert len(client.get("/api/v1/calendar/events", headers=auth_headers).json()["data"]) == 1
    events[0]["status"] = "cancelled"
    assert client.post(path, headers=auth_headers).status_code == 200
    assert client.get("/api/v1/calendar/events", headers=auth_headers).json()["data"] == []
    events[0].pop("status")
    events[0]["summary"] = "Restored meeting"
    assert client.post(path, headers=auth_headers).status_code == 200
    restored = client.get("/api/v1/calendar/events", headers=auth_headers).json()["data"][0]
    assert restored["id"] == first["id"]
    exported = client.post("/api/v1/privacy/exports", headers=auth_headers, json={"format": "json"})
    assert exported.status_code == 201, exported.text
    assert "private-refresh" not in exported.text
    assert '"tokens"' not in exported.text
    assert (
        client.delete(f"/api/v1/calendar-connections/{identity}", headers=auth_headers).status_code
        == 200
    )
    assert client.get("/api/v1/calendar/events", headers=auth_headers).json()["data"] == []


def test_cancelled_google_event_removes_only_its_imported_copy(client, auth_headers):
    """A cancelled remote event deletes its imported copy; unrelated local events survive."""
    events = [
        {
            "id": "external-kept",
            "summary": "Real meeting",
            "start": {"dateTime": "2026-10-04T14:00:00Z"},
            "end": {"dateTime": "2026-10-04T15:00:00Z"},
        }
    ]

    def handler(request):
        if request.url.host == "oauth2.googleapis.com":
            return Response(
                200,
                json={
                    "access_token": "private-access",
                    "refresh_token": "private-refresh",
                    "expires_in": 3600,
                },
            )
        if request.url.host == "www.googleapis.com":
            return Response(200, json={"items": events})
        return Response(200, json={})

    configure(client, handler)
    connect = client.post(
        "/api/v1/calendar-connections/connect", headers=auth_headers, json={"provider": "google"}
    )
    assert connect.status_code == 200, connect.text
    state = parse_qs(urlparse(connect.json()["data"]["authorization_url"]).query)["state"][0]
    assert (
        client.get(
            "/api/v1/calendar-connections/callback/google",
            params={"state": state, "code": "test"},
            follow_redirects=False,
        ).status_code
        == 303
    )
    identity = client.get("/api/v1/calendar-connections", headers=auth_headers).json()["data"][
        "connections"
    ][0]["id"]
    path = f"/api/v1/calendar-connections/{identity}/sync"
    synced = client.post(path, headers=auth_headers)
    assert synced.status_code == 200, synced.text
    assert synced.json()["data"]["imported"] == 1
    imported_id = client.get("/api/v1/calendar/events", headers=auth_headers).json()["data"][0][
        "id"
    ]

    # An unrelated, manually created local event must never be touched by sync.
    local = client.post(
        "/api/v1/calendar/events",
        headers=auth_headers,
        json={
            "title": "Local lunch",
            "category": "appointment",
            "start_at": "2026-11-05T12:00:00Z",
            "end_at": "2026-11-05T13:00:00Z",
        },
    )
    assert local.status_code == 201, local.text
    local_id = local.json()["data"]["id"]

    events[0]["status"] = "cancelled"
    assert client.post(path, headers=auth_headers).status_code == 200
    remaining = client.get("/api/v1/calendar/events", headers=auth_headers).json()["data"]
    assert len(remaining) == 1
    assert remaining[0]["id"] == local_id
    assert imported_id not in {item["id"] for item in remaining}

    events[0].pop("status")
    assert client.post(path, headers=auth_headers).status_code == 200
    assert len(client.get("/api/v1/calendar/events", headers=auth_headers).json()["data"]) == 2

    assert (
        client.delete(f"/api/v1/calendar-connections/{identity}", headers=auth_headers).status_code
        == 200
    )
    remaining = client.get("/api/v1/calendar/events", headers=auth_headers).json()["data"]
    assert len(remaining) == 1
    assert remaining[0]["id"] == local_id
    assert (
        client.delete(f"/api/v1/calendar/events/{local_id}", headers=auth_headers).status_code
        == 204
    )


def test_microsoft_uses_graph_and_does_not_mutate_provider_calendar(client, auth_headers):
    requests = []

    def handler(request):
        requests.append(request)
        if request.url.host == "login.microsoftonline.com":
            return Response(
                200,
                json={
                    "access_token": "graph-access",
                    "refresh_token": "graph-refresh",
                    "expires_in": 3600,
                },
            )
        return Response(
            200,
            json={
                "value": [
                    {
                        "id": "graph-event",
                        "subject": "Appointment",
                        "start": {"dateTime": "2026-10-04T14:00:00", "timeZone": "UTC"},
                        "end": {"dateTime": "2026-10-04T15:00:00", "timeZone": "UTC"},
                    }
                ]
            },
        )

    configure(client, handler)
    start = client.post(
        "/api/v1/calendar-connections/connect", headers=auth_headers, json={"provider": "microsoft"}
    )
    state = parse_qs(urlparse(start.json()["data"]["authorization_url"]).query)["state"][0]
    assert (
        client.get(
            "/api/v1/calendar-connections/callback/microsoft",
            params={"state": state, "code": "test"},
            follow_redirects=False,
        ).status_code
        == 303
    )
    identity = client.get("/api/v1/calendar-connections", headers=auth_headers).json()["data"][
        "connections"
    ][0]["id"]
    response = client.post(f"/api/v1/calendar-connections/{identity}/sync", headers=auth_headers)
    assert response.status_code == 200, response.text
    graph = [request for request in requests if request.url.host == "graph.microsoft.com"]
    assert all(request.method == "GET" for request in graph)
    assert (
        client.get("/api/v1/calendar/events", headers=auth_headers).json()["data"][0]["source"]
        == "microsoft"
    )
