"""Readiness tests storage and fails closed without disclosing errors."""

from unittest.mock import patch

import httpx
import pytest


def test_local_readiness_and_liveness(client):
    assert client.get("/health/live").json() == {"data": {"status": "alive"}}
    response = client.get("/health/readiness")
    assert response.status_code == 200
    assert response.json() == {"data": {"status": "ready"}}
    assert response.headers["cache-control"] == "no-store"


def test_storage_failure_keeps_liveness_and_hides_errors(client):
    with patch.object(
        client.app.state.container.database.engine,
        "connect",
        side_effect=RuntimeError("password=private-secret"),
    ):
        response = client.get("/health/readiness")
        assert response.status_code == 503
        assert "private-secret" not in response.text
        assert client.get("/health/live").status_code == 200


@pytest.mark.parametrize("status", [200, 401, 403, 404, 503])
def test_hosted_readiness_checks_primary_table_without_rows(client, status):
    container = client.app.state.container
    calls = []

    def reply(request):
        calls.append(request)
        return httpx.Response(status)

    container.settings.primary_storage = "supabase"
    container.settings.supabase_url = "https://storage.example"
    container.settings.supabase_anon_key = "test-anon"
    container.settings.supabase_service_role_key = "test-server"
    container._http_client = httpx.AsyncClient(transport=httpx.MockTransport(reply))
    result = client.get("/health/readiness")
    assert result.status_code == (200 if status == 200 else 503)
    assert len(calls) == 1
    assert calls[0].method == "HEAD"
    assert calls[0].url.path == "/rest/v1/tasks"
    assert calls[0].url.params["limit"] == "1"
    assert "test-server" not in result.text


def test_shutdown_closes_instantiated_clients(settings):
    from fastapi.testclient import TestClient

    from orovi.main import create_app

    app = create_app(settings)
    with TestClient(app):
        http_client = app.state.container.http_client
        assert not http_client.is_closed
    assert http_client.is_closed
