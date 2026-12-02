"""Cheap liveness and bounded, read-only dependency readiness probes."""

from __future__ import annotations

import asyncio
from typing import Any

import anyio
import structlog
from fastapi import APIRouter, Request
from sqlalchemy import text
from starlette.responses import JSONResponse

router = APIRouter(prefix="/health", tags=["operations"])
logger = structlog.get_logger(__name__)


@router.get("/live")
async def liveness() -> dict[str, Any]:
    return {"data": {"status": "alive"}}


@router.get("/readiness")
async def readiness(request: Request) -> JSONResponse:
    container = request.app.state.container

    def check_local() -> None:
        with container.database.engine.connect() as connection:
            connection.execute(text("SELECT id FROM tasks LIMIT 1"))

    try:
        async with asyncio.timeout(5.0):
            await anyio.to_thread.run_sync(check_local, abandon_on_cancel=True)
            if container.settings.uses_supabase:
                # HEAD exercises the same table, auth and gateway as primary writes,
                # without retrieving rows or counting a whole table.
                response = await container.http_client.head(
                    f"{container.settings.supabase_url.rstrip('/')}/rest/v1/tasks",
                    params={"select": "id", "limit": "1"},
                    headers={
                        "apikey": container.settings.supabase_anon_key or "",
                        "Authorization": f"Bearer {container.settings.supabase_service_role_key}",
                    },
                    timeout=4.0,
                )
                response.raise_for_status()
    except Exception:
        # Do not expose exception strings: URLs and credentials can occur in them.
        logger.warning("storage_readiness_failed")
        return JSONResponse(
            {"data": {"status": "not_ready"}},
            status_code=503,
            headers={"Cache-Control": "no-store", "Retry-After": "5"},
        )
    return JSONResponse({"data": {"status": "ready"}}, headers={"Cache-Control": "no-store"})
