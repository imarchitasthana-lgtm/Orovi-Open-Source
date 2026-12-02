"""Usage service for token budget widget."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from typing import Any

from orovi.infrastructure.storage.table_store import TableStore


class UsageService:
    """Token usage tracking for budget widget."""

    def __init__(self, store: TableStore):
        self.store = store

    async def get_token_usage(self, household_id: str) -> dict[str, Any]:
        """Return token usage for daily, weekly, monthly periods."""
        now = datetime.now(UTC)
        daily_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        weekly_start = now - timedelta(days=now.weekday())
        weekly_start = weekly_start.replace(hour=0, minute=0, second=0, microsecond=0)
        monthly_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

        try:
            all_usage = await self.store.list("token_usage", filters={"household_id": household_id})
        except Exception:
            all_usage = []

        def period_usage(start: datetime) -> dict[str, Any]:
            period_items = [
                u
                for u in all_usage
                if u.get("created_at")
                and datetime.fromisoformat(u["created_at"].replace("Z", "+00:00")) >= start
            ]
            local_tokens = sum(u.get("local_tokens", 0) for u in period_items)
            cloud_tokens = sum(u.get("cloud_tokens", 0) for u in period_items)
            # Rough cost estimates: local is free, cloud ~$0.002/1k tokens
            return {
                "local_tokens": local_tokens,
                "cloud_tokens": cloud_tokens,
                "local_cost_usd": 0.0,
                "cloud_cost_usd": cloud_tokens * 0.000002,
            }

        return {
            "daily": period_usage(daily_start),
            "weekly": period_usage(weekly_start),
            "monthly": period_usage(monthly_start),
        }

    async def record_usage(
        self,
        household_id: str,
        local_tokens: int = 0,
        cloud_tokens: int = 0,
        model: str | None = None,
    ) -> dict[str, Any]:
        """Record token usage."""
        usage = {
            "id": str(__import__("uuid").uuid4()),
            "household_id": household_id,
            "local_tokens": local_tokens,
            "cloud_tokens": cloud_tokens,
            "model": model,
            "created_at": datetime.now(UTC).isoformat(),
        }
        await self.store.insert("token_usage", usage)
        return usage
