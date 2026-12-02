"""TTL cache for ``AIProvider.health``.

The tablet dashboard polls ``/api/v1/ai/health`` on wake; a 30s
TTL means we refresh provider configuration readiness at most twice a
minute even if the client checks every second. Cache invalidation
follows the elapsed-since-check rule; if a future endpoint needs
to bust the cache, it can call :meth:`invalidate`.
"""

from __future__ import annotations

import asyncio
import time

from orovi.infrastructure.ai.ai_provider import AIProvider
from orovi.infrastructure.ai.ai_types import AIHealthStatus


class AIHealthCache:
    """Async-safe TTL cache around ``AIProvider.health``.

    The hold period is wall-clock seconds (not asyncio loop time)
    so sleep / scheduling variations do not skew the TTL.
    """

    def __init__(self, provider: AIProvider, *, ttl_seconds: float = 30.0) -> None:
        self._provider = provider
        self._ttl = ttl_seconds
        self._lock = asyncio.Lock()
        self._cached: AIHealthStatus | None = None
        self._cached_at: float = 0.0

    async def get(self) -> AIHealthStatus:
        """Return the cached health status, refreshing if expired."""

        now = time.monotonic()
        if self._cached is not None and (now - self._cached_at) < self._ttl:
            return self._cached
        async with self._lock:
            # Re-check after acquiring the lock so concurrent
            # callers do not race to refresh.
            now = time.monotonic()
            if self._cached is not None and (now - self._cached_at) < self._ttl:
                return self._cached
            self._cached = await self._provider.health()
            self._cached_at = now
            return self._cached

    def invalidate(self) -> None:
        """Drop the cached snapshot so the next call re-checks."""

        self._cached = None
        self._cached_at = 0.0
