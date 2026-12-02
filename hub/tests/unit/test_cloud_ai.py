"""Cloud-only routing and upstream recovery, without real provider calls."""

import json

import httpx
import pytest

from orovi.config import Settings
from orovi.di.container import Container
from orovi.infrastructure.ai.ai_types import (
    AIInvalidResponseError,
    AIUnavailableError,
    ChatMessage,
    ChatRequest,
)
from orovi.infrastructure.ai.cloud_provider import OpenAICompatibleProvider
from orovi.infrastructure.ai.null_ai_provider import NullAIProvider


def config(**patch):
    return Settings(
        _env_file=None,
        DATABASE_URL="sqlite:///:memory:",
        CLOUD_AI_ENABLED=True,
        CLOUD_AI_API_KEY="test-key",
        CLOUD_AI_DEFAULT_MODEL="test-model",
        **patch,
    )


def request():
    return ChatRequest(
        model="cloud:test-model", messages=[ChatMessage(role="user", content="Plan my day")]
    )


@pytest.mark.asyncio
async def test_every_entry_point_uses_cloud_and_master_switch_disables_it():
    container = Container(config())
    assert isinstance(container.ai_provider, OpenAICompatibleProvider)
    assert container.ai_provider_for_model("qwen3:8b") is container.ai_provider
    assert container.ai_provider_for_model("cloud:test-model") is container.ai_provider
    assert isinstance(container.ai_provider_for_model("cloud:unknown"), NullAIProvider)
    await container.ai_provider.aclose()
    disabled = Container(config(AI_DISABLED=True))
    assert not disabled.cloud_ai_available()
    assert isinstance(disabled.ai_provider_for_model("cloud:test-model"), NullAIProvider)


@pytest.mark.asyncio
async def test_absent_credentials_never_construct_a_local_provider():
    container = Container(Settings(_env_file=None, DATABASE_URL="sqlite:///:memory:"))
    assert isinstance(container.ai_provider, NullAIProvider)
    assert not (await container.ai_provider.health()).reachable


@pytest.mark.asyncio
async def test_chat_sends_cloud_model_and_credentials_only_to_provider():
    calls = []

    def reply(req):
        calls.append(req)
        return httpx.Response(
            200,
            json={
                "model": "test-model",
                "choices": [{"message": {"content": "Start with your deadline."}}],
                "usage": {"prompt_tokens": 12, "completion_tokens": 8},
            },
        )

    async with httpx.AsyncClient(
        base_url="https://provider.example/v1/", transport=httpx.MockTransport(reply)
    ) as client:
        provider = OpenAICompatibleProvider(
            base_url="https://provider.example/v1",
            api_key="secret-test-key",
            default_model="test-model",
            client=client,
        )
        result = await provider.chat(request())
        assert result.message.content == "Start with your deadline."
        assert result.eval_count == 8
        assert str(calls[0].url) == "https://provider.example/v1/chat/completions"
        assert json.loads(calls[0].content)["model"] == "test-model"
        assert calls[0].headers["Authorization"] == "Bearer secret-test-key"
        assert "secret-test-key" not in str(await provider.health())


@pytest.mark.asyncio
@pytest.mark.parametrize("stream", [False, True])
async def test_rate_limits_are_recoverable_and_never_replayed(stream):
    calls = []

    def reply(req):
        calls.append(req)
        return httpx.Response(429, json={"error": {"message": "secret provider detail"}})

    async with httpx.AsyncClient(
        base_url="https://provider.example/v1/", transport=httpx.MockTransport(reply)
    ) as client:
        provider = OpenAICompatibleProvider(
            base_url="https://provider.example/v1",
            api_key="test",
            default_model="test-model",
            client=client,
        )
        with pytest.raises(AIUnavailableError, match="busy"):
            if stream:
                _ = [chunk async for chunk in provider.stream_chat(request())]
            else:
                await provider.chat(request())
        assert len(calls) == 1


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "ending,expected",
    [
        (
            'data: {"error":{"message":"secret upstream error"}}\n\ndata: [DONE]\n\n',
            AIUnavailableError,
        ),
        ("data: []\n\n", AIInvalidResponseError),
        ("", AIInvalidResponseError),
    ],
)
async def test_interrupted_stream_keeps_deltas_and_raises_controlled_error(ending, expected):
    body = ': keepalive\n\ndata: {"choices":[{"delta":{"content":"Start "}}]}\n\n' + ending
    async with httpx.AsyncClient(
        base_url="https://provider.example/v1/",
        transport=httpx.MockTransport(lambda req: httpx.Response(200, text=body)),
    ) as client:
        provider = OpenAICompatibleProvider(
            base_url="https://provider.example/v1",
            api_key="test",
            default_model="test-model",
            client=client,
        )
        chunks = []
        with pytest.raises(expected) as failure:
            async for chunk in provider.stream_chat(request()):
                chunks.append(chunk)
        assert [chunk.delta for chunk in chunks] == ["Start "]
        assert "secret upstream error" not in str(failure.value)


@pytest.mark.asyncio
async def test_completed_stream_collects_text_and_ignores_keepalives():
    body = ': keepalive\n\ndata: {"choices":[{"delta":{"content":"Hello"}}]}\n\ndata: [DONE]\n\n'
    async with httpx.AsyncClient(
        base_url="https://provider.example/v1/",
        transport=httpx.MockTransport(lambda req: httpx.Response(200, text=body)),
    ) as client:
        provider = OpenAICompatibleProvider(
            base_url="https://provider.example/v1",
            api_key="test",
            default_model="test-model",
            client=client,
        )
        chunks = [chunk async for chunk in provider.stream_chat(request())]
        assert chunks[-1].done
        assert chunks[-1].response.message.content == "Hello"
