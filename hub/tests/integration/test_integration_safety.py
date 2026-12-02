"""No unauthenticated or shared-account integration access; no simulated sync."""

import pytest

ROUTES = [
    ("GET", "/status", None),
    ("GET", "/unread", None),
    ("GET", "/composio/apps", None),
    ("POST", "/sync/all", None),
    ("POST", "/sync/oura", None),
    ("POST", "/composio/connect", {"entity_id": "other-user", "app_name": "NOTION"}),
    ("GET", "/composio/connections/other-user/NOTION", None),
    (
        "POST",
        "/composio/disconnect",
        {"entity_id": "other-user", "connected_account_id": "other-account"},
    ),
]


@pytest.mark.parametrize("method,path,body", ROUTES)
def test_integrations_require_auth(client, method, path, body):
    assert client.request(method, "/api/v1/integrations" + path, json=body).status_code == 401


@pytest.mark.parametrize("method,path,body", ROUTES[3:])
def test_unimplemented_operations_never_report_success(client, auth_headers, method, path, body):
    response = client.request(
        method, "/api/v1/integrations" + path, headers=auth_headers, json=body
    )
    assert response.status_code == 503
    assert response.json()["error"]["code"] == "integration_unavailable"


def test_no_invented_connections_or_sync_progress(client, auth_headers):
    result = client.get("/api/v1/integrations/status", headers=auth_headers)
    assert result.status_code == 200
    assert result.json()["data"] == {"connections": [], "sync_progress": [], "unread_counts": {}}


@pytest.mark.parametrize(
    "flag",
    ["private_conversations_default", "incognito_sessions_enabled", "temporary_chat_default"],
)
def test_unsupported_privacy_promises_are_not_saved(client, auth_headers, flag):
    assert (
        client.patch(
            "/api/v1/privacy/preferences", headers=auth_headers, json={flag: True}
        ).status_code
        == 422
    )
    assert (
        client.get("/api/v1/privacy/preferences", headers=auth_headers).json()["data"][flag]
        is False
    )
