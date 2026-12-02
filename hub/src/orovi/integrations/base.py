"""Integration plugin framework for Orovi.

All integrations follow this pattern:
1. Register in registry
2. Configure via settings (OAuth tokens, API keys)
3. Implement sync (read from external -> store in hub)
4. Optionally implement push (hub -> external)

Health data flows: Device -> Mobile/Cloud API -> Integration -> Hub -> Context
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from datetime import datetime
from typing import Any


class Integration(ABC):
    """Base class for all Orovi integrations."""

    def __init__(self, id: str, name: str, config: dict[str, Any]):
        self.id = id
        self.name = name
        self.config = config
        self.status = "disconnected"  # "connected" | "disconnected" | "error" | "reauth_needed"
        self.last_sync: datetime | None = None
        self.error_message: str | None = None

    @abstractmethod
    async def connect(self) -> bool:
        """Test connection, refresh OAuth tokens if needed. Return True on success."""
        ...

    @abstractmethod
    async def sync(self) -> dict[str, Any]:
        """Pull data from external source into hub context. Return sync stats."""
        ...

    @abstractmethod
    async def get_unread_counts(self) -> dict[str, int]:
        """Get unread counts from external source."""
        ...

    @abstractmethod
    async def get_sync_progress(self) -> dict[str, Any]:
        """Get current sync progress (for progress bars)."""
        ...


class UnavailableIntegration(Integration):
    """A connector without a working import must never report successful sync."""

    async def connect(self) -> bool:
        self.status = "disconnected"
        self.error_message = "This integration is not available yet."
        return False

    async def sync(self) -> dict[str, Any]:
        raise NotImplementedError("This integration is not available yet.")

    async def get_unread_counts(self) -> dict[str, int]:
        return {}

    async def get_sync_progress(self) -> dict[str, Any]:
        return {
            "progress_pct": None,
            "items_processed": None,
            "items_total": None,
            "status": "unavailable",
        }


class IntegrationRegistry:
    """Central registry for all integrations."""

    def __init__(self) -> None:
        self._integrations: dict[str, type[Integration]] = {}
        self._instances: dict[str, Integration] = {}

    def register(self, integration_class: type[Integration]) -> type[Integration]:
        """Decorator to register an integration class."""
        instance = integration_class.__new__(integration_class)
        instance.id = instance.__class__.__name__.lower().replace("integration", "")
        instance.name = instance.__class__.__name__.replace("Integration", "").replace("_", " ")
        self._integrations[instance.id] = integration_class
        return integration_class

    def get_all(self) -> list[type[Integration]]:
        return list(self._integrations.values())

    def create(self, id: str, config: dict[str, Any]) -> Integration:
        """Create an integration instance."""
        if id not in self._integrations:
            raise ValueError(f"Unknown integration: {id}")
        instance = self._integrations[id](id=id, name=id, config=config)
        self._instances[id] = instance
        return instance

    def get_instance(self, id: str) -> Integration | None:
        return self._instances.get(id)


# Global registry
registry = IntegrationRegistry()
