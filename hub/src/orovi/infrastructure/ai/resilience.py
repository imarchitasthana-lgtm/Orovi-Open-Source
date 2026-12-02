"""Per-provider bulkhead and circuit breaker; no automatic billable retries."""

from __future__ import annotations

import asyncio
import time
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from orovi.infrastructure.ai.ai_types import (
    AIInvalidResponseError,
    AITimeoutError,
    AIUnavailableError,
)


class ProviderGuard:
    def __init__(
        self, max_concurrent: int = 4, threshold: int = 5, reset_seconds: float = 30.0
    ) -> None:
        self.max_concurrent = max_concurrent
        self.threshold = threshold
        self.reset_seconds = reset_seconds
        self._active = 0
        self._failures = 0
        self._opened_at: float | None = None
        self._probing = False
        self._lock = asyncio.Lock()

    @property
    def active(self) -> int:
        return self._active

    @property
    def failures(self) -> int:
        return self._failures

    @property
    def opened_at(self) -> float | None:
        return self._opened_at

    @property
    def probing(self) -> bool:
        return self._probing

    @asynccontextmanager
    async def call(self) -> AsyncIterator[None]:
        async with self._lock:
            opened_at = self._opened_at
            probe = opened_at is not None
            if opened_at is not None and (
                self._probing or time.monotonic() - opened_at < self.reset_seconds
            ):
                raise AIUnavailableError("AI is temporarily unavailable. Try again shortly.")
            if self._active >= self.max_concurrent:
                raise AIUnavailableError("AI is busy right now. Try again shortly.")
            self._active += 1
            if probe:
                self._probing = True

        try:
            yield
        except (AITimeoutError, AIUnavailableError, AIInvalidResponseError):
            async with self._lock:
                self._failures += 1
                if probe or self._failures >= self.threshold:
                    self._opened_at = time.monotonic()
            raise
        else:
            # An older in-flight success cannot close a newly opened circuit.
            async with self._lock:
                if probe or self._opened_at is None:
                    self._failures = 0
                    self._opened_at = None
        finally:
            async with self._lock:
                self._active -= 1
                if probe:
                    self._probing = False
