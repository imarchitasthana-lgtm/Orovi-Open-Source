"""Integration tests for the AI /api/v1/ai/* routes (ADR-010 / ADR-012).

Spin up the full FastAPI app via the existing ``client`` fixture,
swap ``Container._ai_provider`` for a programmable
:class:`FakeAIProvider` so every route that reads
``request.app.state.container.ai_provider`` returns the test double
(cloud calls would otherwise require deployment credentials).

Conventions:

* Authentication is exercised via the preexisting ``auth_headers``
  fixture — a Supabase-style JWT signed with the test secret.
* Response envelopes come from ``responses.py``: ``{"data": ...}``
  for success, ``{"error": {"code", "message", "details"}}`` for
  failure (HTTPException → ``code`` is the dict key, validation
  errors return ``validation_error``).
* NDJSON streaming assertions parse frame-by-frame so a single
  assertion failure points at the exact chunk.
"""

from __future__ import annotations

import json
import uuid
from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient

from orovi.infrastructure.ai.ai_types import (
    AIUnavailableError,
    ChatMessage,
    ChatResponse,
)
from orovi.infrastructure.ai.fake_ai_provider import FakeAIProvider
from orovi.infrastructure.ai.null_ai_provider import NullAIProvider

# ---------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------


def _canned_response(content: str = "hello world", model: str = "test-model") -> ChatResponse:
    return ChatResponse(
        model=model,
        message=ChatMessage(role="assistant", content=content),
        prompt_eval_count=12,
        eval_count=4,
        total_duration_ns=1_000_000,
    )


def _inject_fake(client: TestClient, fake: FakeAIProvider) -> FakeAIProvider:
    """Replace the lazy ``Container._ai_provider`` BEFORE any service
    is constructed so the ``ai_provider`` property yields the test
    double for every dependent singleton.
    """

    container = client.app.state.container
    container._ai_provider = fake  # type: ignore[attr-defined]
    # Force lazy construction of the dependent singletons so the
    # provider they captured is the test double.
    _ = container.ai_service
    _ = container.ai_health_cache
    return fake


# ---------------------------------------------------------------------
# Models + health
# ---------------------------------------------------------------------


def test_models_returns_provider_inventory(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    _inject_fake(client, FakeAIProvider())
    response = client.get("/api/v1/ai/models", headers=auth_headers)
    assert response.status_code == 200
    body = response.json()
    assert "data" in body
    assert isinstance(body["data"], list) and body["data"]
    for entry in body["data"]:
        assert "name" in entry


def test_health_returns_ttl_cached_status(client: TestClient, auth_headers: dict[str, str]) -> None:
    _inject_fake(client, FakeAIProvider())
    response = client.get("/api/v1/ai/health", headers=auth_headers)
    assert response.status_code == 200
    payload = response.json()["data"]
    assert payload["reachable"] is True
    assert isinstance(payload["models_available"], list)


def test_health_unreachable_when_provider_disabled(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    container = client.app.state.container
    container._ai_provider = NullAIProvider()  # type: ignore[attr-defined]
    _ = container.ai_health_cache
    response = client.get("/api/v1/ai/health", headers=auth_headers)
    assert response.status_code == 200
    assert response.json()["data"]["reachable"] is False


# ---------------------------------------------------------------------
# Conversations
# ---------------------------------------------------------------------


def test_list_conversations_empty_for_brand_new_principal(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    _inject_fake(client, FakeAIProvider())
    response = client.get("/api/v1/ai/conversations", headers=auth_headers)
    assert response.status_code == 200
    assert response.json()["data"] == []


def test_get_conversation_not_found_for_missing_id(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    _inject_fake(client, FakeAIProvider())
    response = client.get(f"/api/v1/ai/conversations/{uuid.uuid4()}", headers=auth_headers)
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "conversation_not_found"


# ---------------------------------------------------------------------
# Non-streaming chat
# ---------------------------------------------------------------------


def test_chat_non_streaming_returns_envelope(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    fake = _inject_fake(client, FakeAIProvider(canned_response=_canned_response("hello world")))
    response = client.post(
        "/api/v1/ai/chat",
        headers=auth_headers,
        json={"user_message": "hi", "stream": False},
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert "data" in body
    payload = body["data"]
    assert payload["model"] == "test-model"
    assert payload["message"]["content"] == "hello world"
    assert payload["message"]["role"] == "assistant"
    assert payload["prompt_eval_count"] == 12
    assert payload["eval_count"] == 4
    # Provider was invoked exactly once (the assistant turn).
    assert len(fake.calls) == 1


def test_chat_validates_empty_user_message(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    _inject_fake(client, FakeAIProvider())
    response = client.post(
        "/api/v1/ai/chat",
        headers=auth_headers,
        json={"user_message": "", "stream": False},
    )
    # Pydantic min_length=1 -> 422 with the standard validation_error envelope.
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_error"


def test_chat_provider_unavailable_returns_error_envelope(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    def _raise(req):  # noqa: ARG001
        return AIUnavailableError("upstream unreachable")

    _inject_fake(client, FakeAIProvider(raise_on=_raise))
    response = client.post(
        "/api/v1/ai/chat",
        headers=auth_headers,
        json={"user_message": "hi", "stream": False},
    )
    assert response.status_code == 503
    assert response.json()["error"]["code"] == "ai_unavailable"


# ---------------------------------------------------------------------
# Streaming chat
# ---------------------------------------------------------------------


def test_chat_streaming_returns_application_x_ndjson(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    """``stream=true`` (default) emits NDJSON frames per ADR-012:
    incremental ``delta`` frames then a terminal ``done=True
    response=...`` frame.
    """

    _inject_fake(
        client,
        FakeAIProvider(
            canned_streamed_deltas=["Hel", "lo, ", "world!"],
            canned_response=_canned_response("Hello, world!"),
        ),
    )
    response = client.post(
        "/api/v1/ai/chat",
        headers=auth_headers,
        json={"user_message": "hi"},
    )
    assert response.status_code == 200
    assert response.headers["content-type"].startswith("application/x-ndjson")

    frames = [json.loads(line) for line in response.text.split("\n") if line]
    assert len(frames) == 4  # 3 deltas + 1 terminal done

    deltas = [f.get("delta") for f in frames if f.get("delta")]
    assert deltas == ["Hel", "lo, ", "world!"]

    terminal = frames[-1]
    assert terminal["done"] is True
    assert terminal.get("response") is not None
    assert terminal["response"]["message"]["content"] == "Hello, world!"


def test_chat_streaming_provider_unavailable_uses_stable_error_code(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    """Regression (Phase 4): the streaming terminal chunk must map to
    the ADR-012 stable code (``ai_unavailable``) when the provider
    raises :class:`AIUnavailableError`.

    The pre-fix bug emitted ``error="ai_error"`` because the catch
    block consulted a orovi helper that always returned
    ``RuntimeError``; ``type(exc)`` now binds correctly so the
    terminal chunk surfaces the same code string the non-streaming
    envelope does.
    """

    _inject_fake(
        client,
        FakeAIProvider(
            raise_on=lambda _: AIUnavailableError("upstream stream dead"),
        ),
    )
    response = client.post(
        "/api/v1/ai/chat",
        headers=auth_headers,
        json={"user_message": "hi"},  # default stream=true
    )
    assert response.status_code == 200
    assert response.headers["content-type"].startswith("application/x-ndjson")
    frames = [json.loads(line) for line in response.text.split("\n") if line]
    assert frames, "no frames in streaming response"
    terminal = frames[-1]
    assert terminal["done"] is True
    assert terminal.get("error") == "ai_unavailable"
    assert terminal.get("response") is None


# ---------------------------------------------------------------------
# Memory
# ---------------------------------------------------------------------


def test_memory_create_list_and_archive(client: TestClient, auth_headers: dict[str, str]) -> None:
    _inject_fake(client, FakeAIProvider())

    create = client.post(
        "/api/v1/ai/memory",
        headers=auth_headers,
        json={
            "category": "preference",
            "key": "morning_coffee",
            "value": {"drink": "americano", "sugar": False},
            "importance": 7,
        },
    )
    assert create.status_code == 201, create.text
    memory_id = create.json()["data"]["id"]

    listed = client.get("/api/v1/ai/memory", headers=auth_headers)
    assert listed.status_code == 200
    assert any(r["id"] == memory_id and r["is_archived"] is False for r in listed.json()["data"])

    archived = client.post(f"/api/v1/ai/memory/{memory_id}/archive", headers=auth_headers)
    assert archived.status_code == 200
    assert archived.json()["data"]["is_archived"] is True

    with_archived = client.get("/api/v1/ai/memory?include_archived=true", headers=auth_headers)
    assert with_archived.status_code == 200
    assert any(
        r["id"] == memory_id and r["is_archived"] is True for r in with_archived.json()["data"]
    )


def test_memory_importance_out_of_bounds_is_rejected(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    _inject_fake(client, FakeAIProvider())
    response = client.post(
        "/api/v1/ai/memory",
        headers=auth_headers,
        json={"category": "x", "key": "y", "value": "z", "importance": 99},
    )
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_error"


def test_archive_unknown_memory_returns_404(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    _inject_fake(client, FakeAIProvider())
    response = client.post(f"/api/v1/ai/memory/{uuid.uuid4()}/archive", headers=auth_headers)
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "memory_not_found"


# ---------------------------------------------------------------------
# Summaries
# ---------------------------------------------------------------------


def test_summaries_cache_hit_on_repeat_generate(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    """Two identical generate requests for the same period should
    invoke the provider only once (the second hits the cache)."""

    fake = _inject_fake(client, FakeAIProvider(canned_response=_canned_response("-summary-")))
    listed = client.get("/api/v1/ai/summaries", headers=auth_headers)
    assert listed.status_code == 200
    assert listed.json()["data"] == []

    yesterday = (datetime.now(UTC) - timedelta(days=1)).date()
    first = client.post(
        "/api/v1/ai/summaries/generate",
        headers=auth_headers,
        json={"period_type": "daily", "period_start": yesterday.isoformat()},
    )
    assert first.status_code == 201, first.text
    assert first.json()["data"]["content"] == "-summary-"
    assert len(fake.calls) == 1

    second = client.post(
        "/api/v1/ai/summaries/generate",
        headers=auth_headers,
        json={"period_type": "daily", "period_start": yesterday.isoformat()},
    )
    assert second.status_code == 201
    assert second.json()["data"]["content"] == "-summary-"
    assert len(fake.calls) == 1  # cache hit, no extra provider call


def test_summaries_invalid_period_type_rejected(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    _inject_fake(client, FakeAIProvider())
    response = client.get("/api/v1/ai/summaries?period_type=bogus", headers=auth_headers)
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_error"


# ---------------------------------------------------------------------
# AI settings (B-55)
# ---------------------------------------------------------------------


def test_ai_settings_get_returns_defaults(client: TestClient, auth_headers: dict[str, str]) -> None:
    response = client.get("/api/v1/ai/settings", headers=auth_headers)
    assert response.status_code == 200, response.text
    payload = response.json()["data"]
    assert payload["active_model"]
    assert isinstance(payload["fallback_models"], list)
    assert 0.0 <= payload["temperature"] <= 2.0
    assert payload["max_tokens"] > 0
    assert "profile_id" in payload


def test_ai_settings_patch_updates_and_persists(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    model = client.app.state.container.settings.ai_default_active_model
    patch = client.patch(
        "/api/v1/ai/settings",
        headers=auth_headers,
        json={"temperature": 0.4},
    )
    assert patch.status_code == 200, patch.text
    data = patch.json()["data"]
    assert data["active_model"] == model
    assert data["temperature"] == 0.4

    again = client.get("/api/v1/ai/settings", headers=auth_headers)
    assert again.status_code == 200
    assert again.json()["data"]["active_model"] == model
    assert again.json()["data"]["temperature"] == 0.4


def test_ai_settings_patch_rejects_out_of_bounds_temperature(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    response = client.patch("/api/v1/ai/settings", headers=auth_headers, json={"temperature": 99})
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_error"


def test_ai_settings_patch_empty_model_rejected(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    response = client.patch("/api/v1/ai/settings", headers=auth_headers, json={"active_model": ""})
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_error"


def test_local_models_are_rejected(client, auth_headers):
    response = client.patch(
        "/api/v1/ai/settings", headers=auth_headers, json={"active_model": "qwen3:8b"}
    )
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "ai_model_unavailable"


def test_legacy_ai_settings_resolve_to_cloud_without_losing_preferences(client, auth_headers):
    import asyncio

    from tests.conftest import create_test_token

    profile = uuid.uuid4()
    headers = {"Authorization": f"Bearer {create_test_token(profile)}"}
    store = client.app.state.container.primary_store
    asyncio.run(
        store.insert(
            "ai_settings",
            {
                "profile_id": profile,
                "active_model": "qwen3:8b",
                "fallback_models": ["llama3.1"],
                "temperature": 0.3,
                "max_tokens": 1024,
                "morning_plan_time": __import__("datetime").time(8, 0),
            },
        )
    )
    payload = client.get("/api/v1/ai/settings", headers=headers).json()["data"]
    assert payload["active_model"] == client.app.state.container.settings.ai_default_active_model
    assert payload["fallback_models"] == []
    assert payload["temperature"] == 0.3
    assert payload["max_tokens"] == 1024


def test_cloud_capability_respects_master_ai_switch(client, auth_headers):
    settings = client.app.state.container.settings
    settings.cloud_ai_enabled = True
    settings.cloud_ai_api_key = "test-key-not-a-real-key"
    settings.ai_disabled = True
    payload = client.get("/api/v1/ai/settings", headers=auth_headers).json()["data"]
    assert payload["cloud_ai_enabled"] is False
    assert payload["cloud_ai_default_model"] is None
    assert "test-key-not-a-real-key" not in str(payload)


def test_conversation_rename_and_delete_are_owned_and_durable(client):
    from tests.conftest import create_test_token

    _inject_fake(client, FakeAIProvider(canned_response=_canned_response("Useful answer")))
    owner = {"Authorization": f"Bearer {create_test_token(uuid.uuid4())}"}
    stranger = {"Authorization": f"Bearer {create_test_token(uuid.uuid4())}"}
    created = client.post(
        "/api/v1/ai/chat", headers=owner, json={"user_message": "Plan my day", "stream": False}
    )
    identity = created.json()["data"]["conversation_id"]
    path = f"/api/v1/ai/conversations/{identity}"
    assert client.patch(path, headers=stranger, json={"title": "Changed"}).status_code == 404
    assert client.delete(path, headers=stranger).status_code == 404
    assert client.patch(path, headers=owner, json={"title": "   "}).status_code == 422
    renamed = client.patch(path, headers=owner, json={"title": "  My daily plan  "})
    assert renamed.status_code == 200
    assert (
        client.get(path, headers=owner).json()["data"]["conversation"]["title"] == "My daily plan"
    )
    assert client.delete(path, headers=owner).json()["data"]["deleted"] is True
    assert client.get(path, headers=owner).status_code == 404
    assert all(
        row["id"] != identity
        for row in client.get("/api/v1/ai/conversations", headers=owner).json()["data"]
    )


def test_conversation_limit_returns_the_latest_messages_in_order(client, auth_headers):
    _inject_fake(client, FakeAIProvider(canned_response=_canned_response("Answer")))
    created = client.post(
        "/api/v1/ai/chat", headers=auth_headers, json={"user_message": "First", "stream": False}
    )
    identity = created.json()["data"]["conversation_id"]
    for text in ("Second", "Latest"):
        assert (
            client.post(
                "/api/v1/ai/chat",
                headers=auth_headers,
                json={"conversation_id": identity, "user_message": text, "stream": False},
            ).status_code
            == 200
        )
    messages = client.get(
        f"/api/v1/ai/conversations/{identity}?limit=2", headers=auth_headers
    ).json()["data"]["messages"]
    assert [message["content"] for message in messages] == ["Latest", "Answer"]
