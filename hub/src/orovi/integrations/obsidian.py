"""Obsidian connector: unavailable until real account-owned sync is implemented."""

from typing import Any

from orovi.integrations.base import UnavailableIntegration, registry


@registry.register
class ObsidianIntegration(UnavailableIntegration):
    def __init__(
        self, id: str = "obsidian", name: str = "Obsidian", config: dict[str, Any] | None = None
    ):
        super().__init__(id, name, config or {})
