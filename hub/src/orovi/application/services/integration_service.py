"""Integration status until account-owned connections and sync are implemented."""

from dataclasses import dataclass, field
from typing import Any

from orovi.integrations.base import IntegrationRegistry


@dataclass
class IntegrationStatus:
    connections: list[Any] = field(default_factory=list)
    sync_progress: list[Any] = field(default_factory=list)
    unread_counts: dict[str, int] = field(default_factory=dict)


class IntegrationService:
    """Never connect shared provider credentials or manufacture sync results."""

    def __init__(self, registry_instance: IntegrationRegistry | None = None):
        self._instances: dict[str, Any] = {}

    async def get_sync_status(self, household_id: str) -> dict[str, Any]:
        return {"last_sync": None, "status": "idle", "progress_pct": None}

    async def get_dashboard_status(self, household_id: str) -> IntegrationStatus:
        return IntegrationStatus()

    async def sync_all(self, household_id: str) -> dict[str, Any]:
        raise NotImplementedError("External integrations are not available yet.")

    async def sync_integration(self, integration_id: str) -> dict[str, Any]:
        raise NotImplementedError("External integrations are not available yet.")
