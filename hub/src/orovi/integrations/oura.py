"""Oura connector: unavailable until real account-owned sync is implemented."""

from typing import Any

from orovi.integrations.base import UnavailableIntegration, registry


@registry.register
class OuraIntegration(UnavailableIntegration):
    def __init__(self, id: str = "oura", name: str = "Oura", config: dict[str, Any] | None = None):
        super().__init__(id, name, config or {})
