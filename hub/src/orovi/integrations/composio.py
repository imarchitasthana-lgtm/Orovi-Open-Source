"""Composio integration — user-managed connections to 250+ tools."""

from __future__ import annotations

import os
from typing import Any

import httpx

from orovi.integrations.base import Integration, registry


@registry.register
class ComposioIntegration(Integration):
    """Composio connector: manage user OAuth connections to 250+ apps."""

    def __init__(
        self,
        id: str = "composio",
        name: str = "Composio",
        config: dict[str, Any] | None = None,
    ):
        super().__init__(id, name, config or {})
        self.api_key = self.config.get("api_key") or os.getenv("COMPOSIO_API_KEY")
        self.base_url = "https://backend.composio.dev/api/v1"
        self._client: httpx.AsyncClient | None = None

    @property
    def client(self) -> httpx.AsyncClient:
        if self._client is None:
            self._client = httpx.AsyncClient(
                base_url=self.base_url,
                headers={"x-api-key": self.api_key or ""},
                timeout=30.0,
            )
        return self._client

    async def connect(self) -> bool:
        """Verify API key works by listing available apps."""
        if not self.api_key:
            self.status = "reauth_needed"
            self.error_message = "Composio API key not configured (COMPOSIO_API_KEY required)"
            return False
        try:
            resp = await self.client.get("/apps", params={"page_size": 1})
            resp.raise_for_status()
            self.status = "connected"
            self.error_message = None
            return True
        except Exception as exc:
            self.status = "error"
            self.error_message = f"Composio connection failed: {exc}"
            return False

    async def create_connection(
        self, entity_id: str, app_name: str, redirect_url: str | None = None
    ) -> dict[str, Any]:
        """Initiate OAuth connection for a user entity to an app."""
        payload = {"entity_id": entity_id, "app": app_name}
        if redirect_url:
            payload["redirect_url"] = redirect_url
        resp = await self.client.post("/connected_accounts/initiate", json=payload)
        resp.raise_for_status()
        data = resp.json()
        if not isinstance(data, dict):
            raise ValueError("Invalid Composio response")
        return data

    async def get_connection_status(self, entity_id: str, app_name: str) -> dict[str, Any]:
        """Check if entity has an active connection to app."""
        resp = await self.client.get(
            "/connected_accounts",
            params={"entity_id": entity_id, "app": app_name, "status": "ACTIVE"},
        )
        resp.raise_for_status()
        data = resp.json()
        if not isinstance(data, dict):
            raise ValueError("Invalid Composio response")
        return data

    async def disconnect(self, entity_id: str, connected_account_id: str) -> bool:
        """Disconnect a connected account."""
        resp = await self.client.delete(
            f"/connected_accounts/{connected_account_id}",
            params={"entity_id": entity_id},
        )
        resp.raise_for_status()
        return True

    async def list_available_apps(self, category: str | None = None) -> list[dict[str, Any]]:
        """List all available apps, optionally filtered by category."""
        params: dict[str, str | int] = {"page_size": 100}
        if category:
            params["category"] = category
        resp = await self.client.get("/apps", params=params)
        resp.raise_for_status()
        data = resp.json()
        items = data.get("items", data.get("data", [])) if isinstance(data, dict) else data
        if not isinstance(items, list) or not all(isinstance(item, dict) for item in items):
            raise ValueError("Invalid Composio app catalog")
        return items

    async def sync(self) -> dict[str, Any]:
        raise NotImplementedError("Account-owned external sync is not available yet.")

    async def get_unread_counts(self) -> dict[str, int]:
        return {}

    async def get_sync_progress(self) -> dict[str, Any]:
        return {
            "progress_pct": None,
            "items_processed": None,
            "items_total": None,
            "status": "unavailable",
        }
