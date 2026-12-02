"""Storage service for widget status."""

from __future__ import annotations

import os
from typing import Any

from orovi.infrastructure.database.engine import Database
from orovi.infrastructure.storage.table_store import TableStore


class StorageService:
    """Storage stats for hub status widget."""

    def __init__(self, database: Database, primary_store: TableStore):
        self.database = database
        self.primary_store = primary_store

    async def get_stats(self) -> dict[str, Any]:
        """Return storage stats for dashboard."""
        sqlite_mb = 0
        supabase_mb = 0
        embeddings_count = 0

        # Get SQLite size
        try:
            db_path = self.database.engine.url.database
            if db_path and os.path.exists(db_path):
                sqlite_mb = os.path.getsize(db_path) // (1024 * 1024)
        except Exception:
            pass

        # Count embeddings in local store (if table exists)
        try:
            rows = await self.primary_store.list("embeddings", filters={})
            embeddings_count = len(rows)
        except Exception:
            pass

        return {
            "sqlite_mb": sqlite_mb,
            "supabase_mb": supabase_mb,
            "embeddings_count": embeddings_count,
        }
