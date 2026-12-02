"""Health service for hub status widget."""

from __future__ import annotations

import time
from typing import Any

from orovi.config import Settings
from orovi.di.container import Container


class HealthService:
    """Hub health check for status widget."""

    def __init__(self, settings: Settings, container: Container | None = None):
        self.settings = settings
        self._container = container
        self._started_at = time.time()

    async def check_all(self) -> dict[str, Any]:
        """Return health status for dashboard."""
        started = time.monotonic()
        ai = await self._container.ai_health_cache.get() if self._container else None
        return {
            "latency_ms": int((time.monotonic() - started) * 1000),
            "started_at": self._started_at,
            "ai_configured": bool(ai and ai.reachable),
            "ai_error": ai.error if ai else "AI is not configured",
        }
