"""Tests for the actual Orovi ProviderGuard in resilience.py.

Uses a fake monotonic clock patched onto the resilience module's ``time``
name (``SimpleNamespace(monotonic=...)``) rather than patching global
``time.monotonic``, which is shared with the asyncio event loop.
"""

from __future__ import annotations

import asyncio
import unittest
from types import SimpleNamespace
from unittest import mock

from orovi.infrastructure.ai import resilience
from orovi.infrastructure.ai.ai_types import AITimeoutError, AIUnavailableError


class _FakeClock:
    """Steppable fake monotonic clock."""

    def __init__(self, start: float = 0.0) -> None:
        self.now = start

    def __call__(self) -> float:
        return self.now


class TestWorkerRecovery(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self) -> None:
        self.clock = _FakeClock(0.0)
        self._patcher = mock.patch.object(resilience, "time", SimpleNamespace(monotonic=self.clock))
        self._patcher.start()
        self.addCleanup(self._patcher.stop)

    def advance(self, seconds: float) -> None:
        self.clock.now += seconds

    async def test_circuit_opens_after_threshold_then_probe_cycle(self) -> None:
        """After threshold failures calls reject; a failing probe restarts the
        reset interval; a successful probe closes the circuit."""
        guard = resilience.ProviderGuard(max_concurrent=4, threshold=5, reset_seconds=30.0)

        # Five failures open the circuit (clock is still 0.0). The injected
        # AITimeoutError propagates out of the guard.
        for _ in range(5):
            with self.assertRaises(AITimeoutError):
                async with guard.call():
                    raise AITimeoutError("provider timeout")
        self.assertIsNotNone(guard.opened_at)
        first_opened_at = guard.opened_at

        # Calls are rejected until reset_seconds elapses.
        with self.assertRaises(AIUnavailableError):
            async with guard.call():
                pass

        # Reset interval elapsed: a probe is admitted but fails, restarting
        # the reset interval.
        self.advance(30.0)
        with self.assertRaises(AITimeoutError):
            async with guard.call():
                raise AITimeoutError("probe failure")
        self.assertIsNotNone(guard.opened_at)
        self.assertGreater(guard.opened_at, first_opened_at)

        # Calls still reject before the new reset interval elapses.
        with self.assertRaises(AIUnavailableError):
            async with guard.call():
                pass

        # New reset interval elapsed: a successful probe closes the circuit.
        self.advance(30.0)
        async with guard.call():
            pass
        self.assertIsNone(guard.opened_at)
        self.assertEqual(guard.failures, 0)

    async def test_older_success_after_circuit_opened_does_not_close(self) -> None:
        """An older admitted successful call finishing after another in-flight
        call opens the circuit must not close the newly open circuit."""
        guard = resilience.ProviderGuard(max_concurrent=4, threshold=2, reset_seconds=30.0)
        start_b = asyncio.Event()

        async def slow_call_a() -> None:
            async with guard.call():
                await start_b.wait()  # stay in-flight while B opens circuit

        # Admit A and let it block inside its call.
        task_a = asyncio.create_task(slow_call_a())
        await asyncio.sleep(0)

        # B fails twice while A is in-flight, opening the circuit.
        for _ in range(2):
            with self.assertRaises(AITimeoutError):
                async with guard.call():
                    raise AITimeoutError("provider timeout")

        self.assertIsNotNone(guard.opened_at)
        b_opened_at = guard.opened_at

        # Let A finish successfully; it must not close B's newly open circuit.
        start_b.set()
        await task_a

        self.assertIsNotNone(guard.opened_at)
        self.assertEqual(guard.opened_at, b_opened_at)

        # Calls remain rejected while the circuit is still open.
        with self.assertRaises(AIUnavailableError):
            async with guard.call():
                pass


if __name__ == "__main__":
    unittest.main()
