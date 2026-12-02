"""Synthetic in-process checks; never a claim of hosted capacity or a long soak."""
import asyncio
import json
import math
import time
import tracemalloc
from collections import Counter
from types import SimpleNamespace
from unittest.mock import patch

import httpx
import structlog
from fastapi import FastAPI

from orovi.infrastructure.ai.ai_types import AIUnavailableError
from orovi.infrastructure.ai.resilience import ProviderGuard
from orovi.presentation.api.operations import RequestLimitsMiddleware


async def drill():
    structlog.configure(processors=[structlog.processors.JSONRenderer()], logger_factory=structlog.ReturnLoggerFactory())
    app = FastAPI()
    entered, release = asyncio.Event(), asyncio.Event()

    @app.get('/api/v1/core')
    async def core():
        await asyncio.sleep(.005)
        return {'saved': 'synthetic'}

    @app.get('/api/v1/held')
    async def held():
        entered.set()
        await release.wait()
        return {'done': True}

    @app.get('/health/live')
    async def live():
        return {'data': {'status': 'alive'}}

    limits = RequestLimitsMiddleware(app, max_concurrent=1, burst=10000)
    transport = httpx.ASGITransport(limits)
    async with httpx.AsyncClient(transport=transport, base_url='http://synthetic') as client:
        holding = asyncio.create_task(client.get('/api/v1/held'))
        await asyncio.wait_for(entered.wait(), 2)
        rejected = await client.get('/api/v1/core')
        assert rejected.status_code == 503 and rejected.headers['retry-after'] == '1'
        assert (await client.get('/health/live')).status_code == 200
        release.set()
        assert (await asyncio.wait_for(holding, 2)).status_code == 200
        assert limits.active == 0
        assert (await client.get('/api/v1/core')).status_code == 200
        limits.max_concurrent = 4
        semaphore = asyncio.Semaphore(16)

        async def request():
            async with semaphore:
                start = time.monotonic()
                response = await client.get('/api/v1/core')
                return response.status_code, (time.monotonic() - start) * 1000

        tracemalloc.start()
        samples = await asyncio.wait_for(asyncio.gather(*(request() for _ in range(200))), 10)
        _, peak = tracemalloc.get_traced_memory()
        tracemalloc.stop()
        counts = Counter(status for status, _ in samples)
        assert counts[200] > 0 and counts[503] > 0 and set(counts) <= {200, 503}
        assert limits.active == 0 and (await client.get('/api/v1/core')).status_code == 200
        latencies = sorted(ms for status, ms in samples if status == 200)
        percentiles = {f'p{p}': round(latencies[math.ceil(len(latencies)*p/100)-1], 3) for p in [50, 95, 99]}
        clock = [100.0]
        with patch('orovi.presentation.api.operations.time', SimpleNamespace(monotonic=lambda: clock[0])):
            rate = RequestLimitsMiddleware(app, burst=1, requests_per_minute=60)
            async with httpx.AsyncClient(transport=httpx.ASGITransport(rate), base_url='http://synthetic') as rate_client:
                assert (await rate_client.get('/api/v1/core')).status_code == 200
                throttled = await rate_client.get('/api/v1/core')
                assert throttled.status_code == 429 and throttled.headers['retry-after'] == '1'
                assert (await rate_client.get('/health/live')).status_code == 200
                clock[0] += 2
                assert (await rate_client.get('/api/v1/core')).status_code == 200

        clock = [0.0]
        with patch('orovi.infrastructure.ai.resilience.time', SimpleNamespace(monotonic=lambda: clock[0])):
            guard = ProviderGuard()
            for _ in range(5):
                try:
                    async with guard.call():
                        raise AIUnavailableError('synthetic outage')
                except AIUnavailableError:
                    pass
            assert guard.opened_at is not None
            try:
                async with guard.call():
                    raise AssertionError('open circuit admitted call')
            except AIUnavailableError:
                pass
            assert (await client.get('/api/v1/core')).status_code == 200
            clock[0] = 31.0
            async with guard.call():
                try:
                    async with guard.call():
                        raise AssertionError('second recovery probe admitted')
                except AIUnavailableError:
                    pass
            assert guard.opened_at is None
            for _ in range(100):
                entered = asyncio.Event()

                async def cancel_me():
                    async with guard.call():
                        entered.set()
                        await asyncio.Future()

                task = asyncio.create_task(cancel_me())
                await asyncio.wait_for(entered.wait(), 2)
                task.cancel()
                try:
                    await asyncio.wait_for(task, 2)
                except asyncio.CancelledError:
                    pass
                assert guard.active == 0 and guard.failures == 0 and not guard.probing
    return {'scope': 'synthetic local ASGI, not hosted capacity or soak', 'requests': 200, 'status_counts': dict(counts), 'successful_latency_ms': percentiles, 'peak_traced_bytes': peak, 'overload_and_rate_recovery': True, 'liveness_during_overload': True, 'core_during_ai_outage': True, 'breaker_recovery': True, 'cancellations_without_leak': 100}


if __name__ == '__main__':
    print(json.dumps(asyncio.run(drill()), indent=2))
