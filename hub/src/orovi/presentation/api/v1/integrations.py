"""Authenticated integration compatibility routes.

Account-owned connections and real sync are not implemented. Do not expose
server-global credentials or accept caller-supplied external account identities.
"""

from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from orovi.presentation.api.dependencies import get_current_profile
from orovi.presentation.api.responses import ok

router = APIRouter(
    prefix="/integrations", tags=["integrations"], dependencies=[Depends(get_current_profile)]
)


class ComposioConnectIn(BaseModel):
    entity_id: str
    app_name: str
    redirect_url: str | None = None


class ComposioDisconnectIn(BaseModel):
    entity_id: str
    connected_account_id: str


def unavailable() -> None:
    raise HTTPException(
        status_code=503,
        detail={
            "code": "integration_unavailable",
            "message": "External integrations are not available yet.",
        },
    )


@router.get("/status")
async def integrations_status() -> dict[str, Any]:
    return ok({"connections": [], "sync_progress": [], "unread_counts": {}})


@router.get("/unread")
async def unread_counts() -> dict[str, Any]:
    return ok({})


@router.get("/composio/apps")
async def composio_apps(category: str | None = None) -> dict[str, Any]:
    return ok({"apps": []})


@router.post("/sync/all")
async def sync_all() -> None:
    unavailable()


@router.post("/sync/{integration_id}")
async def sync_one(integration_id: str) -> None:
    unavailable()


@router.post("/composio/connect")
async def composio_connect(body: ComposioConnectIn) -> None:
    unavailable()


@router.get("/composio/connections/{entity_id}/{app_name}")
async def composio_connection_status(entity_id: str, app_name: str) -> None:
    unavailable()


@router.post("/composio/disconnect")
async def composio_disconnect(body: ComposioDisconnectIn) -> None:
    unavailable()
