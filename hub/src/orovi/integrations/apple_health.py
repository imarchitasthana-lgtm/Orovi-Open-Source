"""Apple Health connector: unavailable until real account-owned sync is implemented."""

from typing import Any

from orovi.integrations.base import UnavailableIntegration, registry


@registry.register
class AppleHealthIntegration(UnavailableIntegration):
    def __init__(
        self,
        id: str = "apple_health",
        name: str = "Apple Health",
        config: dict[str, Any] | None = None,
    ):
        super().__init__(id, name, config or {})
