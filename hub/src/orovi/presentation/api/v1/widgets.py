"""Widget API endpoints — /api/v1/widgets/*.

Single source of truth for all dashboard widgets (web, mobile, CLI, desktop).
"""

from __future__ import annotations

import time
import uuid
from datetime import datetime
from typing import Annotated, Any

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    Request,
    WebSocket,
    WebSocketDisconnect,
)
from pydantic import BaseModel

from orovi.application.security.principal import Principal
from orovi.presentation.api.dependencies import get_current_principal, get_current_profile
from orovi.presentation.api.responses import ok

router = APIRouter(prefix="/widgets", tags=["widgets"])


# =============================================================================
# DTOs / Response Models
# =============================================================================


class HubStatusWidget(BaseModel):
    """GET /widgets/status"""

    hub: HubInfo
    model: ModelInfo
    storage: StorageInfo
    sync: SyncInfo

    class HubInfo(BaseModel):
        online: bool
        latency_ms: int
        uptime_sec: int
        version: str

    class ModelInfo(BaseModel):
        active: str
        tier: str  # "local" | "cloud"
        queue_depth: int
        avg_latency_ms: int

    class StorageInfo(BaseModel):
        sqlite_mb: int
        supabase_mb: int
        embeddings_count: int

    class SyncInfo(BaseModel):
        last_sync: str | None
        status: str  # "idle" | "syncing" | "error"
        progress_pct: int | None = None


class EventInfo(BaseModel):
    time: str
    title: str
    location: str | None = None


class BriefingWidget(BaseModel):
    """GET /widgets/briefing/{morning,evening}"""

    generated_at: str
    weather: WeatherInfo
    calendar: CalendarInfo
    tasks: TasksInfo
    inbox: InboxInfo
    health: HealthInfo
    news: NewsInfo
    focus_suggestion: str

    class WeatherInfo(BaseModel):
        temp: int
        condition: str
        high_low: str

    class CalendarInfo(BaseModel):
        events: list[EventInfo]

    class TasksInfo(BaseModel):
        top_3: list[str]
        total_open: int

    class InboxInfo(BaseModel):
        email: int
        slack: int
        other: int

    class HealthInfo(BaseModel):
        sleep_score: int | None = None
        hrv: int | None = None
        readiness: int | None = None

    class NewsInfo(BaseModel):
        summary: str
        top_3_headlines: list[str]


class CaptureInboxWidget(BaseModel):
    """GET /widgets/capture/inbox"""

    items: list[CaptureItem]
    count_unprocessed: int

    class CaptureItem(BaseModel):
        id: str
        type: str  # "voice" | "text" | "photo" | "link" | "email_forward"
        preview: str
        created_at: str
        processed: bool


class PersonalStatusWidget(BaseModel):
    """GET /focus"""

    focus_items: list[StatusInfo]
    proposals: list[ReminderInfo]

    class StatusInfo(BaseModel):
        id: str
        label: str
        status: str  # "idle" | "working" | "done" | "error"
        current_focus: str | None = None
        last_activity: str | None = None

    class ReminderInfo(BaseModel):
        id: str
        category: str
        title: str
        description: str
        created_at: str
        action_required: bool


class IntegrationStatusWidget(BaseModel):
    """GET /widgets/integrations/status"""

    connections: list[ConnectionInfo]
    sync_progress: list[SyncProgressInfo]
    unread_counts: dict[str, int]

    class ConnectionInfo(BaseModel):
        id: str
        name: str
        status: str  # "connected" | "disconnected" | "error" | "reauth_needed"
        last_sync: str | None = None
        error_message: str | None = None

    class SyncProgressInfo(BaseModel):
        integration_id: str
        progress_pct: int
        items_processed: int
        items_total: int
        status: str


class UsageTokensWidget(BaseModel):
    """GET /widgets/usage/tokens"""

    daily: PeriodUsage
    weekly: PeriodUsage
    monthly: PeriodUsage

    class PeriodUsage(BaseModel):
        local_tokens: int
        cloud_tokens: int
        local_cost_usd: float
        cloud_cost_usd: float


# =============================================================================
# Helpers
# =============================================================================


async def _get_container(request: Request) -> Any:
    return request.app.state.container


async def _get_principal(request: Request) -> Principal | None:
    # Reuse existing auth dependency pattern
    # This is a simplified version - in real usage, we'd inject properly
    # For now, we'll get it from the request state if available
    return getattr(request.state, "principal", None)


# =============================================================================
# REST Endpoints
# =============================================================================


@router.get("/status", response_model=dict)
async def get_status(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    """Hub, model, storage, and sync status for dashboard pulse widget."""
    container = await _get_container(request)

    # Get hub health
    health = await container.health_service.check_all()

    # Get model status (from AI service)
    from orovi.application.services.personal_ai import personal_ai_service

    service = await personal_ai_service(container, current_principal.profile_id)
    model_status = await service.get_status()

    # Get storage stats
    storage_stats = await container.storage_service.get_stats()

    # Get sync status
    sync_status = await container.integration_service.get_sync_status(
        current_principal.household_id
    )

    return ok(
        HubStatusWidget(
            hub=HubStatusWidget.HubInfo(
                online=True,
                latency_ms=health.get("latency_ms", 0),
                uptime_sec=int(time.time() - health.get("started_at", time.time())),
                version="1.0.0",
            ),
            model=HubStatusWidget.ModelInfo(
                active=model_status.get("active_model", "unconfigured"),
                tier=model_status.get("tier", "local"),
                queue_depth=model_status.get("queue_depth", 0),
                avg_latency_ms=model_status.get("avg_latency_ms", 0),
            ),
            storage=HubStatusWidget.StorageInfo(
                sqlite_mb=storage_stats.get("sqlite_mb", 0),
                supabase_mb=storage_stats.get("supabase_mb", 0),
                embeddings_count=storage_stats.get("embeddings_count", 0),
            ),
            sync=HubStatusWidget.SyncInfo(
                last_sync=sync_status.get("last_sync"),
                status=sync_status.get("status", "idle"),
                progress_pct=sync_status.get("progress_pct"),
            ),
        ).model_dump(mode="json")
    )


@router.get("/briefing/{kind}", response_model=dict)
async def get_briefing(
    kind: str,
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    """Morning or evening briefing widget data."""
    if kind not in ("morning", "evening"):
        raise HTTPException(status_code=400, detail="kind must be 'morning' or 'evening'")

    container = await _get_container(request)
    briefing = await container.briefing_service.get_briefing(
        household_id=current_principal.household_id,
        kind=kind,
        profile_id=current_principal.profile_id,
    )

    if not briefing:
        # Return empty but valid structure
        return ok(
            BriefingWidget(
                generated_at=datetime.utcnow().isoformat(),
                weather=BriefingWidget.WeatherInfo(temp=0, condition="unknown", high_low="--"),
                calendar=BriefingWidget.CalendarInfo(events=[]),
                tasks=BriefingWidget.TasksInfo(top_3=[], total_open=0),
                inbox=BriefingWidget.InboxInfo(email=0, slack=0, other=0),
                health=BriefingWidget.HealthInfo(),
                news=BriefingWidget.NewsInfo(
                    summary="No briefing generated yet", top_3_headlines=[]
                ),
                focus_suggestion="Run briefing cron or wait for next scheduled run",
            ).model_dump(mode="json")
        )

    # Briefing service returns a dict with text_summary, focus_text, etc.
    # Convert to BriefingWidget format
    if isinstance(briefing, dict):
        return ok(
            BriefingWidget(
                generated_at=briefing.get("generated_at", datetime.utcnow().isoformat()),
                weather=BriefingWidget.WeatherInfo(temp=0, condition="unknown", high_low="--"),
                calendar=BriefingWidget.CalendarInfo(
                    events=briefing.get("calendar_events_real", [])
                ),
                tasks=BriefingWidget.TasksInfo(
                    top_3=briefing.get("open_tasks_real", [])[:3],
                    total_open=len(briefing.get("open_tasks_real", [])),
                ),
                inbox=BriefingWidget.InboxInfo(email=0, slack=0, other=0),
                health=BriefingWidget.HealthInfo(
                    sleep_score=briefing.get("health_state", {}).get("sleep_hours"),
                    hrv=briefing.get("health_state", {}).get("hrv"),
                    readiness=briefing.get("health_state", {}).get("readiness"),
                ),
                news=BriefingWidget.NewsInfo(
                    summary=briefing.get("news_state", {}).get("note", "Not implemented"),
                    top_3_headlines=[],
                ),
                focus_suggestion=briefing.get("focus_text", "Focus on consolidation"),
            ).model_dump(mode="json")
        )

    return ok(briefing.model_dump(mode="json"))


@router.get("/capture/inbox", response_model=dict)
async def get_capture_inbox(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
) -> dict[str, Any]:
    """Unprocessed capture items for inbox widget."""
    container = await _get_container(request)
    items = await container.capture_service.get_inbox(
        household_id=current_principal.household_id,
        limit=limit,
    )

    return ok(
        CaptureInboxWidget(
            items=[
                CaptureInboxWidget.CaptureItem(
                    id=str(item.id),
                    type=item.type,
                    preview=item.preview,
                    created_at=item.created_at.isoformat(),
                    processed=item.processed,
                )
                for item in items
            ],
            count_unprocessed=sum(1 for i in items if not i.processed),
        ).model_dump(mode="json")
    )


@router.get("/focus", response_model=dict)
async def get_focus(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    """Personal focus — returns real briefing data, not agent swarm."""
    container = await _get_container(request)
    # Use briefing service for real aggregated focus state
    briefing = await container.briefing_service.get_briefing(
        household_id=str(current_principal.household_id)
        if current_principal.household_id
        else "default",
        kind="morning",
        profile_id=current_principal.profile_id,
    )
    focus_text = ""
    events: list[dict[str, Any]] = []
    tasks: list[dict[str, Any]] = []
    health_state: dict[str, Any] = {}
    if briefing and hasattr(briefing, "focus_suggestion_real"):
        focus_text = briefing.focus_suggestion_real
        events = getattr(briefing, "calendar_events_real", [])
        tasks = getattr(briefing, "open_tasks_real", [])
        health_state = getattr(briefing, "health_state", {})
    # Build honest focus widget from real data — no agent references
    event_titles = [e.get("title", "") for e in events if isinstance(e, dict) and "title" in e]
    task_titles = [t for t in tasks if isinstance(t, str) and t][:3]
    return ok(
        {
            "focus_text": focus_text,
            "calendar_events": event_titles,
            "open_tasks_top_3": task_titles,
            "health_state": health_state,
            "honest_state": True,
        }
    )


@router.get("/integrations/status", response_model=dict)
async def get_integrations_status(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    """Integration connection status + sync progress + unread counts."""
    container = await _get_container(request)
    status_data = await container.integration_service.get_dashboard_status(
        current_principal.household_id
    )

    connections = status_data.connections
    sync_progress = status_data.sync_progress
    unread_counts = status_data.unread_counts

    return ok(
        IntegrationStatusWidget(
            connections=[
                IntegrationStatusWidget.ConnectionInfo(
                    id=str(c["id"]),
                    name=c["name"],
                    status=c["status"],
                    last_sync=c["last_sync"].isoformat() if c["last_sync"] else None,
                    error_message=c["error_message"],
                )
                for c in connections
            ],
            sync_progress=[
                IntegrationStatusWidget.SyncProgressInfo(
                    integration_id=str(s["integration_id"]),
                    progress_pct=s["progress_pct"],
                    items_processed=s["items_processed"],
                    items_total=s["items_total"],
                    status=s["status"],
                )
                for s in sync_progress
            ],
            unread_counts=unread_counts,
        ).model_dump(mode="json")
    )


@router.get("/usage/tokens", response_model=dict)
async def get_usage_tokens(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
) -> dict[str, Any]:
    """Token usage for budget widget."""
    container = await _get_container(request)
    usage = await container.usage_service.get_token_usage(current_principal.household_id)

    return ok(
        UsageTokensWidget(
            daily=UsageTokensWidget.PeriodUsage(**usage["daily"]),
            weekly=UsageTokensWidget.PeriodUsage(**usage["weekly"]),
            monthly=UsageTokensWidget.PeriodUsage(**usage["monthly"]),
        ).model_dump(mode="json")
    )


# =============================================================================
# WebSocket for Real-Time Updates
# =============================================================================


class WidgetWSManager:
    """Manages WebSocket connections for widget real-time updates."""

    def __init__(self) -> None:
        self.active_connections: dict[uuid.UUID, list[WebSocket]] = {}

    async def connect(self, household_id: uuid.UUID, websocket: WebSocket) -> None:
        await websocket.accept()
        if household_id not in self.active_connections:
            self.active_connections[household_id] = []
        self.active_connections[household_id].append(websocket)

    def disconnect(self, household_id: uuid.UUID, websocket: WebSocket) -> None:
        if household_id in self.active_connections:
            self.active_connections[household_id].remove(websocket)
            if not self.active_connections[household_id]:
                del self.active_connections[household_id]

    async def broadcast(self, household_id: uuid.UUID, message: dict[str, Any]) -> None:
        if household_id in self.active_connections:
            dead = []
            for ws in self.active_connections[household_id]:
                try:
                    await ws.send_json(message)
                except Exception:
                    dead.append(ws)
            for ws in dead:
                self.disconnect(household_id, ws)


ws_manager = WidgetWSManager()


@router.websocket("/ws")
async def widgets_websocket(
    websocket: WebSocket,
    household_id: Annotated[uuid.UUID, Query()],
    token: str = Query(...),  # JWT for auth
) -> None:
    """WebSocket for real-time widget updates.

    Message types (server -> client):
    - {"type": "proposal", "payload": {...}}
    - {"type": "sync_progress", "payload": {...}}
    - {"type": "briefing_ready", "payload": {"kind": "morning|evening"}}
    - {"type": "capture_received", "payload": {...}}
    - {"type": "intent_update", "payload": {...}}
    - {"type": "hub_status", "payload": {...}}
    """
    try:
        principal = await get_current_principal(websocket.app.state.container, f"Bearer {token}")
    except (HTTPException, ValueError, TypeError):
        await websocket.close(code=1008)
        return
    if principal.household_id != household_id:
        await websocket.close(code=1008)
        return
    await ws_manager.connect(household_id, websocket)

    try:
        # Send initial state
        await websocket.send_json(
            {"type": "connected", "payload": {"household_id": str(household_id)}}
        )

        # Keep alive, handle incoming (ping/pong, subscriptions)
        while True:
            await websocket.receive_text()
            # Handle client messages (subscriptions, pings)
            # For now, just echo
            await websocket.send_json({"type": "pong", "payload": {}})

    except WebSocketDisconnect:
        ws_manager.disconnect(household_id, websocket)
    except Exception:
        ws_manager.disconnect(household_id, websocket)


# =============================================================================
# Internal: Called by services to push updates
# =============================================================================


async def push_sync_progress(household_id: uuid.UUID, progress: dict[str, Any]) -> None:
    await ws_manager.broadcast(household_id, {"type": "sync_progress", "payload": progress})


async def push_briefing_ready(household_id: uuid.UUID, kind: str) -> None:
    await ws_manager.broadcast(household_id, {"type": "briefing_ready", "payload": {"kind": kind}})


async def push_capture_received(household_id: uuid.UUID, capture: dict[str, Any]) -> None:
    await ws_manager.broadcast(household_id, {"type": "capture_received", "payload": capture})


async def push_intent_update(household_id: uuid.UUID, intent: dict[str, Any]) -> None:
    await ws_manager.broadcast(household_id, {"type": "intent_update", "payload": intent})


async def push_hub_status(household_id: uuid.UUID, status: dict[str, Any]) -> None:
    await ws_manager.broadcast(household_id, {"type": "hub_status", "payload": status})
