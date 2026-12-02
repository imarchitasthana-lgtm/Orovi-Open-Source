"""Verify the NVIDIA wire option is scoped to its actual endpoint and models."""

import json

import httpx
import pytest

from orovi.infrastructure.ai.ai_types import ChatMessage, ChatRequest
from orovi.infrastructure.ai.cloud_provider import OpenAICompatibleProvider


@pytest.mark.asyncio
@pytest.mark.parametrize("stream", [False, True])
@pytest.mark.parametrize(
    "base,model,expected",
    [
        ("https://integrate.api.nvidia.com/v1", "nvidia/nemotron-3-super-120b-a12b", True),
        ("https://integrate.api.nvidia.com/v1", "nvidia/nemotron-3.5-super-vl-120b-a12b", True),
        ("https://provider.example/v1", "nvidia/nemotron-3-super-120b-a12b", False),
        (
            "https://integrate.api.nvidia.com.evil.example/v1",
            "nvidia/nemotron-3-super-120b-a12b",
            False,
        ),
        ("https://integrate.api.nvidia.com/v1", "other/model", False),
    ],
)
async def test_nvidia_option_reaches_only_supported_requests(stream, base, model, expected):
    calls = []

    def reply(request):
        calls.append(json.loads(request.content))
        if stream:
            return httpx.Response(
                200, text='data: {"choices":[{"delta":{"content":"OK"}}]}\n\ndata: [DONE]\n\n'
            )
        return httpx.Response(200, json={"choices": [{"message": {"content": "OK"}}]})

    async with httpx.AsyncClient(
        base_url=base + "/", transport=httpx.MockTransport(reply)
    ) as client:
        provider = OpenAICompatibleProvider(
            base_url=base, api_key="test", default_model=model, client=client
        )
        request = ChatRequest(
            model="cloud:" + model, messages=[ChatMessage(role="user", content="test")]
        )
        if stream:
            chunks = [chunk async for chunk in provider.stream_chat(request)]
            assert chunks[-1].response.message.content == "OK"
        else:
            assert (await provider.chat(request)).message.content == "OK"
        assert len(calls) == 1
        assert calls[0]["stream"] is stream
        if expected:
            assert calls[0]["chat_template_kwargs"] == {"enable_thinking": False}
        else:
            assert "chat_template_kwargs" not in calls[0]
