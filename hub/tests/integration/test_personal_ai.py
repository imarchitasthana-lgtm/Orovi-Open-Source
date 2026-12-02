import asyncio
import json
import uuid

import httpx
import jwt
from cryptography.fernet import Fernet

from orovi.application.services.personal_ai import PersonalAI
from tests.conftest import create_test_token

ROOT = "/api/v1/ai/key"
TEST_KEY = "test-only-personal-key"


def configure(client):
    container = client.app.state.container
    container.settings.ai_key_encryption_key = Fernet.generate_key().decode()
    return container


def save(client, headers, **patch):
    return client.put(
        ROOT,
        headers=headers,
        json={
            "provider": "openrouter",
            "model": "test/model",
            "api_key": TEST_KEY,
            "max_tokens": 128,
            "revision": 0,
            **patch,
        },
    )


def test_secret_encryption_export_and_account_isolation(client, auth_headers):
    container = configure(client)
    result = save(client, auth_headers)
    assert result.status_code == 200, result.text
    assert TEST_KEY not in result.text
    assert result.json()["data"]["verified_at"] is None
    claims = jwt.decode(
        auth_headers["Authorization"].split()[1], options={"verify_signature": False}
    )
    owner = uuid.UUID(claims["sub"])
    row = asyncio.run(container.primary_store.get("product_records", PersonalAI.identity(owner)))
    encrypted = row["payload"]["key"]
    assert TEST_KEY not in json.dumps(row["payload"])
    assert (
        Fernet(container.settings.ai_key_encryption_key.encode())
        .decrypt(encrypted.encode())
        .decode()
        == TEST_KEY
    )
    exported = client.post("/api/v1/privacy/exports", headers=auth_headers, json={"scope": "all"})
    assert exported.status_code == 201
    assert "ai_credentials" not in exported.text
    assert encrypted not in exported.text
    other = {"Authorization": f"Bearer {create_test_token(uuid.uuid4())}"}
    assert not client.get(ROOT, headers=other).json()["data"]["configured"]
    assert save(client, auth_headers).status_code == 409
    assert client.get("/api/v1/records/ai_credentials", headers=auth_headers).status_code == 422
    invalid = save(client, auth_headers, provider="bad")
    assert invalid.status_code == 422
    assert TEST_KEY not in invalid.text


def test_chat_stream_probe_and_removal_use_only_the_owners_key(client, auth_headers):
    container = configure(client)
    calls = []

    def provider(request):
        calls.append(request)
        assert str(request.url) == "https://openrouter.ai/api/v1/chat/completions"
        assert request.headers["authorization"] == f"Bearer {TEST_KEY}"
        body = json.loads(request.content)
        assert body["model"] == "test/model"
        assert body["max_tokens"] <= 128
        if body["stream"]:
            return httpx.Response(
                200,
                text='data: {"choices":[{"delta":{"content":"OK"}}]}\n\ndata: [DONE]\n\n',
                headers={"content-type": "text/event-stream"},
            )
        return httpx.Response(
            200, json={"model": "test/model", "choices": [{"message": {"content": "OK"}}]}
        )

    container._http_client = httpx.AsyncClient(transport=httpx.MockTransport(provider))
    saved = save(client, auth_headers).json()["data"]
    settings = client.get("/api/v1/ai/settings", headers=auth_headers).json()["data"]
    assert settings["active_model"] == "cloud:test/model"
    assert settings["max_tokens"] == 128
    assert not client.get("/api/v1/ai/health", headers=auth_headers).json()["data"]["reachable"]
    tested = client.post(ROOT + "/test", headers=auth_headers)
    assert tested.status_code == 200, tested.text
    assert tested.json()["data"]["verified_at"]
    for stream in [False, True]:
        response = client.post(
            "/api/v1/ai/chat",
            headers=auth_headers,
            json={"user_message": "Test message", "stream": stream},
        )
        assert response.status_code == 200, response.text
        assert "OK" in response.text
    other = {"Authorization": f"Bearer {create_test_token(uuid.uuid4())}"}
    assert (
        client.post(
            "/api/v1/ai/chat",
            headers=other,
            json={"user_message": "Other account", "stream": False},
        ).status_code
        == 503
    )
    assert len(calls) == 3
    assert (
        client.delete(ROOT + f"?revision={saved['revision']}", headers=auth_headers).status_code
        == 409
    )
    current = client.get(ROOT, headers=auth_headers).json()["data"]
    removed = client.delete(ROOT + f"?revision={current['revision']}", headers=auth_headers)
    assert removed.status_code == 200, removed.text
    assert not removed.json()["data"]["configured"]
    assert (
        client.post(
            "/api/v1/ai/chat",
            headers=auth_headers,
            json={"user_message": "After removal", "stream": False},
        ).status_code
        == 503
    )
    assert len(calls) == 3


def test_failed_probe_and_disabled_ai_never_claim_verification(client, auth_headers):
    assert save(client, auth_headers).status_code == 503
    container = configure(client)
    container._http_client = httpx.AsyncClient(
        transport=httpx.MockTransport(
            lambda _: httpx.Response(401, json={"error": "private-provider-details"})
        )
    )
    saved = save(client, auth_headers).json()["data"]
    failed = client.post(ROOT + "/test", headers=auth_headers)
    assert failed.status_code == 503
    assert "private-provider-details" not in failed.text
    assert client.get(ROOT, headers=auth_headers).json()["data"]["verified_at"] is None
    disabled = save(client, auth_headers, api_key=None, enabled=False, revision=saved["revision"])
    assert disabled.status_code == 200
    assert not disabled.json()["data"]["enabled"]
    container.settings.ai_disabled = True
    assert client.post(ROOT + "/test", headers=auth_headers).status_code == 503


def test_erasure_removes_the_personal_key(client, auth_headers):
    configure(client)
    assert save(client, auth_headers).status_code == 200
    assert client.delete("/api/v1/privacy/data/all", headers=auth_headers).status_code == 200
    assert not client.get(ROOT, headers=auth_headers).json()["data"]["configured"]


def test_journal_autosave_does_not_send_contents_to_a_provider(client, auth_headers):
    from unittest.mock import Mock

    container = configure(client)
    assert save(client, auth_headers).status_code == 200
    pipeline = Mock()
    container._journal_extraction_pipeline = pipeline
    entry = client.get("/api/v1/journal/today", headers=auth_headers).json()["data"]
    response = client.put(
        f"/api/v1/journal/{entry['id']}",
        headers=auth_headers,
        json={"content": "Private writing", "revision_id": entry["revision_id"]},
    )
    assert response.status_code == 200, response.text
    pipeline.schedule_for.assert_not_called()
