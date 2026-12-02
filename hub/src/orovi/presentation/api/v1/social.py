"""Social publishing endpoints (launch calendar + posting).

* ``GET  /api/v1/social/calendar`` — render the launch-week calendar from
  ``docs/Marketing.md`` §6 as schedule-ready payloads. Never posts.
* ``POST /api/v1/social/publish`` — publish selected posts (or all due)
  through the configured provider; ``{"dry_run": true}`` previews without
  touching the network. Unconfigured real publishes return 503
  ``social_not_configured``.
"""

from __future__ import annotations

from datetime import date
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Request, status

from orovi.application.dto.social_dto import SocialPublishIn
from orovi.application.security.principal import Principal
from orovi.application.social.social_service import SocialNotConfiguredError
from orovi.presentation.api.dependencies import get_current_principal
from orovi.presentation.api.responses import ok

router = APIRouter(prefix="/social", tags=["social"])


@router.get("/calendar")
async def get_calendar(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
    launch_date: date | None = None,
) -> dict[str, Any]:
    service = request.app.state.container.social_service
    return ok(service.calendar(launch_date).model_dump(mode="json"))


@router.post("/publish")
async def publish_posts(
    request: Request,
    body: SocialPublishIn,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
) -> dict[str, Any]:
    service = request.app.state.container.social_service
    try:
        result = await service.publish(body)
    except SocialNotConfiguredError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={"code": "social_not_configured", "message": str(exc)},
        ) from exc
    return ok(result.model_dump(mode="json"))
