"""Prometheus metrics endpoint for the hub."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from time import perf_counter
from typing import Any

from fastapi import APIRouter, Request, Response
from prometheus_client import (
    CONTENT_TYPE_LATEST,
    Counter,
    Gauge,
    Histogram,
    generate_latest,
)
from sqlalchemy import event
from sqlalchemy.engine import Engine

router = APIRouter(prefix="/metrics", tags=["operations"], include_in_schema=False)

# ─────────────────────────────────────────────────────────────────
# Metric Definitions
# ─────────────────────────────────────────────────────────────────

HTTP_REQUESTS_TOTAL = Counter(
    "http_requests_total",
    "Total HTTP requests",
    ["method", "path", "status_code"],
)

HTTP_REQUEST_DURATION_SECONDS = Histogram(
    "http_request_duration_seconds",
    "HTTP request latency in seconds",
    ["method", "path"],
    buckets=[0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1.0, 2.5, 5.0, 10.0],
)

AI_REQUESTS_TOTAL = Counter(
    "ai_requests_total",
    "Total AI provider requests",
    ["model", "status"],
)

AI_REQUEST_DURATION_SECONDS = Histogram(
    "ai_request_duration_seconds",
    "AI provider request latency in seconds",
    ["model"],
    buckets=[0.1, 0.25, 0.5, 1.0, 2.5, 5.0, 10.0, 30.0, 60.0],
)

AI_TOKENS_TOTAL = Counter(
    "ai_tokens_total",
    "Total AI tokens consumed",
    ["model", "type"],  # type: prompt, completion
)

DB_QUERY_DURATION_SECONDS = Histogram(
    "db_query_duration_seconds",
    "Database query latency in seconds",
    ["query_type"],
    buckets=[0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1.0],
)

SYNC_OUTBOX_PENDING = Gauge(
    "sync_outbox_pending",
    "Number of pending sync outbox entries",
)

SYNC_OUTBOX_PROCESSING = Gauge(
    "sync_outbox_processing",
    "Number of sync outbox entries being processed",
)

SYNC_OUTBOX_FAILED = Gauge(
    "sync_outbox_failed",
    "Number of failed sync outbox entries",
)

SYNC_CONFLICTS_TOTAL = Counter(
    "sync_conflicts_total",
    "Total number of sync conflicts detected",
)

CACHE_HIT_RATIO = Gauge(
    "cache_hit_ratio",
    "Cache hit ratio (0-1)",
)

ACTIVE_USERS = Gauge(
    "active_users",
    "Number of active users",
)

ACTIVE_SESSIONS = Gauge(
    "active_sessions",
    "Number of active sessions",
)

# ─────────────────────────────────────────────────────────────────
# Middleware for HTTP Metrics
# ─────────────────────────────────────────────────────────────────

NORMALIZED_PATHS = {
    "/api/v1/tasks/": "/api/v1/tasks/{id}",
    "/api/v1/goals/": "/api/v1/goals/{id}",
    "/api/v1/journal/": "/api/v1/journal/{id}",
    "/api/v1/calendar/": "/api/v1/calendar/{id}",
}


def normalize_path(path: str) -> str:
    """Normalize path for metrics cardinality control."""
    for prefix, replacement in NORMALIZED_PATHS.items():
        if path.startswith(prefix):
            return replacement
    return path


async def metrics_middleware(
    request: Request, call_next: Callable[[Request], Awaitable[Response]]
) -> Response:
    """Middleware to record HTTP request metrics."""
    method = request.method
    path = normalize_path(request.url.path)
    start = perf_counter()

    try:
        response = await call_next(request)
        status_code = response.status_code
    except Exception:
        status_code = 500
        raise
    finally:
        duration = perf_counter() - start
        HTTP_REQUESTS_TOTAL.labels(method=method, path=path, status_code=status_code).inc()
        HTTP_REQUEST_DURATION_SECONDS.labels(method=method, path=path).observe(duration)

    return response


# ─────────────────────────────────────────────────────────────────
# Database Query Metrics
# ─────────────────────────────────────────────────────────────────


@event.listens_for(Engine, "before_cursor_execute")
def before_cursor_execute(
    conn: Any, cursor: Any, statement: str, parameters: Any, context: Any, executemany: bool
) -> None:
    context._query_start_time = perf_counter()


@event.listens_for(Engine, "after_cursor_execute")
def after_cursor_execute(
    conn: Any, cursor: Any, statement: str, parameters: Any, context: Any, executemany: bool
) -> None:
    if hasattr(context, "_query_start_time"):
        duration = perf_counter() - context._query_start_time
        # Classify query type
        stmt_lower = statement.strip().lower()
        if stmt_lower.startswith("select"):
            query_type = "select"
        elif stmt_lower.startswith("insert"):
            query_type = "insert"
        elif stmt_lower.startswith("update"):
            query_type = "update"
        elif stmt_lower.startswith("delete"):
            query_type = "delete"
        else:
            query_type = "other"
        DB_QUERY_DURATION_SECONDS.labels(query_type=query_type).observe(duration)


# ─────────────────────────────────────────────────────────────────
# Metrics Endpoint
# ─────────────────────────────────────────────────────────────────


@router.get("", include_in_schema=False)
async def metrics() -> Response:
    """Prometheus metrics endpoint."""
    return Response(content=generate_latest(), media_type=CONTENT_TYPE_LATEST)


# ─────────────────────────────────────────────────────────────────
# Helper Functions for Application Code
# ─────────────────────────────────────────────────────────────────


def record_ai_request(
    model: str, status: str, duration: float, prompt_tokens: int = 0, completion_tokens: int = 0
) -> None:
    """Record AI request metrics."""
    AI_REQUESTS_TOTAL.labels(model=model, status=status).inc()
    AI_REQUEST_DURATION_SECONDS.labels(model=model).observe(duration)
    if prompt_tokens:
        AI_TOKENS_TOTAL.labels(model=model, type="prompt").inc(prompt_tokens)
    if completion_tokens:
        AI_TOKENS_TOTAL.labels(model=model, type="completion").inc(completion_tokens)


def record_sync_outbox(pending: int, processing: int, failed: int) -> None:
    """Record sync outbox metrics."""
    SYNC_OUTBOX_PENDING.set(pending)
    SYNC_OUTBOX_PROCESSING.set(processing)
    SYNC_OUTBOX_FAILED.set(failed)


def record_sync_conflict() -> None:
    """Record a sync conflict."""
    SYNC_CONFLICTS_TOTAL.inc()


def set_cache_hit_ratio(ratio: float) -> None:
    """Set cache hit ratio."""
    CACHE_HIT_RATIO.set(ratio)


def set_active_users(count: int) -> None:
    """Set active users count."""
    ACTIVE_USERS.set(count)


def set_active_sessions(count: int) -> None:
    """Set active sessions count."""
    ACTIVE_SESSIONS.set(count)
