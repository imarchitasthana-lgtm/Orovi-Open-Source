"""Notion connector: unavailable until real account-owned sync is implemented."""

from typing import Any

from orovi.integrations.base import UnavailableIntegration, registry


@registry.register
class NotionIntegration(UnavailableIntegration):
    def __init__(
        self, id: str = "notion", name: str = "Notion", config: dict[str, Any] | None = None
    ):
        super().__init__(id, name, config or {})
