"""No billable retries; bounded parallelism and half-open recovery."""

import asyncio

import httpx
import pytest

from orovi.infrastructure.ai.ai_types import AITimeoutError, AIUnavailableError, ChatRequest
from orovi.infrastructure.ai.cloud_provider import OpenAICompatibleProvider
from orovi.infrastructure.ai.resilience import ProviderGuard


@pytest.mark.asyncio
async def test_breaker_stops_calls_then_allows_one_recovery_probe(monkeypatch):
    clock = [0.0]
    monkeypatch.setattr("orovi.infrastructure.ai.resilience.time.monotonic", lambda: clock[0])
    guard = ProviderGuard(threshold=2)
    for _ in range(2):
        with pytest.raises(AIUnavailableError):
            async with guard.call():
                raise AIUnavailableError("outage")
    with pytest.raises(AIUnavailableError):
        async with guard.call():
            pytest.fail("open breaker must reject")
    clock[0] = 31.0
    async with guard.call():
        with pytest.raises(AIUnavailableError):
            async with guard.call():
                pytest.fail("only one half-open probe")
    assert guard.opened_at is None
    assert guard.active == 0


@pytest.mark.asyncio
async def test_bulkhead_rejects_immediately_and_releases():
    guard = ProviderGuard(max_concurrent=1)
    async with guard.call():
        with pytest.raises(AIUnavailableError, match="busy"):
            async with guard.call():
                pytest.fail("bulkhead must reject")
    async with guard.call():
        pass
    assert guard.active == 0


@pytest.mark.asyncio
async def test_total_deadline_reclaims_slow_provider_with_retries():
    calls = []

    async def slow(request):
        calls.append(request)
        await asyncio.sleep(1)
        return httpx.Response(200)

    async with httpx.AsyncClient(transport=httpx.MockTransport(slow)) as client:
        provider = OpenAICompatibleProvider(
            base_url="https://ai.example",
            api_key="test",
            default_model="test",
            client=client,
            request_timeout=0.01,
        )
        with pytest.raises(AITimeoutError):
            await provider.chat(ChatRequest(model="test", messages=[]))
        # With retry logic, we expect 3 attempts (max_attempts=3)
        assert len(calls) == 3
        assert provider._guard.active == 0


@pytest.mark.asyncio
async def test_closing_stream_releases_upstream_and_bulkhead():
    from contextlib import aclosing

    from orovi.infrastructure.ai.ai_types import ChatStreamChunk

    closed = []

    async def source(_request):
        try:
            yield ChatStreamChunk(done=False, delta="hello")
            await asyncio.sleep(10)
        finally:
            closed.append(True)

    async with httpx.AsyncClient() as client:
        provider = OpenAICompatibleProvider(
            base_url="https://ai.example", api_key="test", default_model="test", client=client
        )
        provider._stream_chat = source
        async with aclosing(provider.stream_chat(ChatRequest(model="test", messages=[]))) as stream:
            assert (await anext(stream)).delta == "hello"
        assert closed == [True]
        assert provider._guard.active == 0
