"""Focused bulkhead tests for the actual ProviderGuard.

Uses asyncio.Events for admission signalling and exact exception
assertions. No polling and no wall-clock sleeps.
"""

from __future__ import annotations

import asyncio
import unittest

from orovi.infrastructure.ai.ai_types import AIUnavailableError
from orovi.infrastructure.ai.resilience import ProviderGuard


class TestWorkerBulkheadFocused(unittest.IsolatedAsyncioTestCase):
    async def test_max_concurrent_2_overlap(self) -> None:
        guard = ProviderGuard(max_concurrent=2)

        admitted1 = asyncio.Event()
        admitted2 = asyncio.Event()
        admitted3 = asyncio.Event()
        release2 = asyncio.Event()
        release3 = asyncio.Event()

        async def hold(name: str, admitted: asyncio.Event, release: asyncio.Event) -> None:
            async with guard.call():
                admitted.set()
                await release.wait()  # block until released; not a sleep

        # Two held tasks overlap; both signal admission.
        t1 = asyncio.create_task(hold("t1", admitted1, asyncio.Event()))
        t2 = asyncio.create_task(hold("t2", admitted2, release2))
        await asyncio.wait_for(admitted1.wait(), timeout=2)
        await asyncio.wait_for(admitted2.wait(), timeout=2)
        self.assertEqual(guard.active, 2)

        # A third concurrent call must raise AIUnavailableError (busy).
        with self.assertRaisesRegex(AIUnavailableError, "busy"):
            async with guard.call():
                self.fail("third call must not enter the bulkhead")
        self.assertEqual(guard.active, 2)

        # Cancellation of one held task releases exactly one slot.
        t1.cancel()
        with self.assertRaises(asyncio.CancelledError):
            await t1
        self.assertEqual(guard.active, 1)

        # A replacement call can enter while the other is still held.
        t3 = asyncio.create_task(hold("t3", admitted3, release3))
        await asyncio.wait_for(admitted3.wait(), timeout=2)
        self.assertEqual(guard.active, 2)

        # Release the remaining held tasks.
        release2.set()
        await t2
        release3.set()
        await t3

        # Final cleanup leaves no active capacity in use.
        self.assertEqual(guard.active, 0)

    async def test_value_error_propagates_and_releases_capacity(self) -> None:
        guard = ProviderGuard(max_concurrent=2)

        # A non-provider error must propagate...
        with self.assertRaisesRegex(ValueError, "boom"):
            async with guard.call():
                raise ValueError("boom")

        # ...release capacity...
        self.assertEqual(guard.active, 0)

        # ...without counting as a failure or opening the circuit.
        self.assertEqual(guard.failures, 0)
        self.assertIsNone(guard.opened_at)


if __name__ == "__main__":
    unittest.main()
