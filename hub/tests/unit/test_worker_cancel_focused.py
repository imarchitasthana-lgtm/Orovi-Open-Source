"""Focused cancellation tests for ProviderGuard."""

from __future__ import annotations

import asyncio
import unittest
from types import SimpleNamespace
from unittest.mock import patch

from orovi.infrastructure.ai.ai_types import AIUnavailableError
from orovi.infrastructure.ai.resilience import ProviderGuard


class TestWorkerCancelFocused(unittest.IsolatedAsyncioTestCase):
    async def _held_call(
        self, guard: ProviderGuard, entered: asyncio.Event, release: asyncio.Event
    ) -> None:
        """Enter guard.call, signal entry, then block on release until cancelled."""
        async with guard.call():
            entered.set()
            await release.wait()

    async def test_cancellation_while_admitted_releases_capacity(self):
        clock = [0.0]
        with patch(
            "orovi.infrastructure.ai.resilience.time",
            SimpleNamespace(monotonic=lambda: clock[0]),
        ):
            guard = ProviderGuard(max_concurrent=1, threshold=5, reset_seconds=30.0)
            entered = asyncio.Event()
            release = asyncio.Event()  # never set -> task held until cancelled
            task = asyncio.create_task(self._held_call(guard, entered, release))
            await asyncio.wait_for(entered.wait(), timeout=2)
            self.assertEqual(guard.active, 1)
            self.assertEqual(guard.failures, 0)

            task.cancel()
            with self.assertRaises(asyncio.CancelledError):
                await asyncio.wait_for(task, timeout=2)

            # Cancellation while admitted releases active capacity and does not increase failures.
            self.assertEqual(guard.active, 0)
            self.assertEqual(guard.failures, 0)

    async def test_cancellation_of_half_open_probe_clears_probing(self):
        clock = [0.0]
        reset_seconds = 5.0
        with patch(
            "orovi.infrastructure.ai.resilience.time",
            SimpleNamespace(monotonic=lambda: clock[0]),
        ):
            guard = ProviderGuard(max_concurrent=4, threshold=2, reset_seconds=reset_seconds)

            # Fake clock at 0 BEFORE causing the failure that opens the circuit.
            clock[0] = 0.0
            for _ in range(guard.threshold):
                with self.assertRaises(AIUnavailableError):
                    async with guard.call():
                        raise AIUnavailableError("boom")
            self.assertIsNotNone(guard.opened_at)
            self.assertEqual(guard.active, 0)
            self.assertFalse(guard.probing)

            # Advance the fake clock past reset BEFORE starting the held half-open probe.
            clock[0] = reset_seconds + 1.0

            entered = asyncio.Event()
            release = asyncio.Event()  # never set -> probe held until cancelled
            task = asyncio.create_task(self._held_call(guard, entered, release))
            await asyncio.wait_for(entered.wait(), timeout=2)
            self.assertTrue(guard.probing)
            self.assertEqual(guard.active, 1)

            task.cancel()
            with self.assertRaises(asyncio.CancelledError):
                await asyncio.wait_for(task, timeout=2)

            # Cancellation clears the half-open probe state
            # while preserving the open circuit.
            self.assertEqual(guard.active, 0)
            self.assertFalse(guard.probing)
            self.assertIsNotNone(guard.opened_at)

            # A second probe may enter the same expired-open circuit and exit successfully.
            entered2 = asyncio.Event()
            release2 = asyncio.Event()
            task2 = asyncio.create_task(self._held_call(guard, entered2, release2))
            await asyncio.wait_for(entered2.wait(), timeout=2)
            release2.set()
            await asyncio.wait_for(task2, timeout=2)
            self.assertEqual(guard.active, 0)
            self.assertFalse(guard.probing)


if __name__ == "__main__":
    unittest.main()
