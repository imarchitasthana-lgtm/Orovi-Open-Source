"""FastAPI application entry point."""

from __future__ import annotations

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, Request

from orovi.config import Settings, configure_logging, get_settings
from orovi.di.container import Container
from orovi.presentation.api.metrics import metrics_middleware
from orovi.presentation.api.metrics import router as metrics_router
from orovi.presentation.api.middleware import install_security_middleware
from orovi.presentation.api.probes import router as probes_router
from orovi.presentation.api.responses import install_exception_handlers
from orovi.presentation.api.v1.agent import router as agent_router
from orovi.presentation.api.v1.ai import router as ai_router
from orovi.presentation.api.v1.auth import router as auth_router
from orovi.presentation.api.v1.calendar import router as calendar_router
from orovi.presentation.api.v1.calendar_connections import router as calendar_connections_router
from orovi.presentation.api.v1.calendar_free_time import router as calendar_free_time_router
from orovi.presentation.api.v1.focus import router as focus_router
from orovi.presentation.api.v1.goals import router as goals_router
from orovi.presentation.api.v1.growth import router as growth_router
from orovi.presentation.api.v1.health import router as health_router
from orovi.presentation.api.v1.integrations import router as integrations_router
from orovi.presentation.api.v1.journal import router as journal_router
from orovi.presentation.api.v1.notification_preferences import (
    router as notification_preferences_router,
)
from orovi.presentation.api.v1.notifications import router as notifications_router
from orovi.presentation.api.v1.onboarding import router as onboarding_router
from orovi.presentation.api.v1.planner import router as planner_router
from orovi.presentation.api.v1.preferences import router as preferences_router
from orovi.presentation.api.v1.privacy import router as privacy_router
from orovi.presentation.api.v1.records import router as records_router
from orovi.presentation.api.v1.reviews import router as reviews_router
from orovi.presentation.api.v1.routines import router as routines_router
from orovi.presentation.api.v1.search import router as search_router
from orovi.presentation.api.v1.social import router as social_router
from orovi.presentation.api.v1.support import router as support_router
from orovi.presentation.api.v1.tasks import router as tasks_router
from orovi.presentation.api.v1.waitlist import router as waitlist_router
from orovi.presentation.api.v1.widgets import router as widgets_router


def create_app(settings: Settings | None = None) -> FastAPI:
    """Create and configure the FastAPI application."""
    settings = settings or get_settings()
    configure_logging(settings.log_level)

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        container = app.state.container
        # Start sync engine if using Supabase
        if settings.uses_supabase:
            await container.sync_engine.start()
        try:
            yield
        finally:
            if settings.uses_supabase:
                await container.sync_engine.stop()
            await container.aclose()

    app = FastAPI(
        # No trailing-slash redirects: the web layer proxies /api/v1/*
        # and strips trailing slashes, so a 307 with an absolute
        # Location would escape the proxy. Routes are canonical
        # without trailing slashes; wrong forms 404 cleanly.
        redirect_slashes=False,
        lifespan=lifespan,
        title="Orovi Hub",
        version="1.0.0",
        description="Personal life OS API with local-first and explicitly disclosed cloud AI.",
    )

    install_exception_handlers(app)
    from fastapi.responses import JSONResponse

    from orovi.infrastructure.storage.task_workflows import WorkflowError

    @app.exception_handler(WorkflowError)
    async def workflow_error(request: Request, exc: Any) -> Any:
        messages = {
            "task_blocked": "Complete the prerequisite tasks first.",
            "dependency_cycle": "This dependency would create a cycle.",
            "dependency_not_found": "A prerequisite task is unavailable.",
            "goal_not_found": "The selected goal is unavailable.",
            "task_changed": "This task changed. Reload and try again.",
            "recurring_deadline_required": "Recurring tasks need a deadline.",
        }
        return JSONResponse(
            status_code=409,
            content={
                "ok": False,
                "error": {
                    "code": str(exc),
                    "message": messages.get(str(exc), "Task update could not be saved."),
                },
            },
        )

    install_security_middleware(app, settings)

    # Metrics middleware (must be before security middleware for full request capture)
    app.middleware("http")(metrics_middleware)

    container = Container(settings)
    container.database.create_tables()
    app.state.container = container

    app.include_router(health_router)
    app.include_router(probes_router)
    app.include_router(metrics_router)  # Prometheus metrics
    app.include_router(waitlist_router, prefix="/api/v1")
    app.include_router(auth_router, prefix="/api/v1")
    app.include_router(tasks_router, prefix="/api/v1")
    app.include_router(preferences_router, prefix="/api/v1")
    app.include_router(reviews_router, prefix="/api/v1")
    app.include_router(growth_router, prefix="/api/v1")
    app.include_router(records_router, prefix="/api/v1")
    app.include_router(planner_router, prefix="/api/v1")
    app.include_router(privacy_router, prefix="/api/v1")
    app.include_router(onboarding_router, prefix="/api/v1")
    app.include_router(calendar_connections_router, prefix="/api/v1")
    app.include_router(calendar_router, prefix="/api/v1")
    app.include_router(calendar_free_time_router, prefix="/api/v1")
    app.include_router(focus_router, prefix="/api/v1")
    app.include_router(goals_router, prefix="/api/v1")
    app.include_router(social_router, prefix="/api/v1")
    app.include_router(support_router, prefix="/api/v1")
    app.include_router(ai_router, prefix="/api/v1")
    app.include_router(journal_router, prefix="/api/v1")
    app.include_router(notifications_router, prefix="/api/v1")
    app.include_router(notification_preferences_router, prefix="/api/v1")
    app.include_router(search_router, prefix="/api/v1")
    app.include_router(widgets_router, prefix="/api/v1")
    app.include_router(integrations_router, prefix="/api/v1")
    app.include_router(agent_router, prefix="/api/v1")
    app.include_router(routines_router, prefix="/api/v1")

    return app


app = create_app()
