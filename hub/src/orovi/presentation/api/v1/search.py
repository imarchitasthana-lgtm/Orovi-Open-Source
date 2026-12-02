"""Global search endpoints — /api/v1/search.

The hub owns search so no invented data ever reaches the palette:
results come from rows the caller actually owns. See
:class:`SearchService` for the entity scope and ranking rules.
"""

from __future__ import annotations

from typing import Annotated, Any

from fastapi import APIRouter, Depends, Query, Request

from orovi.application.search import SearchService
from orovi.application.security.principal import Principal
from orovi.presentation.api.dependencies import get_current_profile
from orovi.presentation.api.responses import ok

router = APIRouter(prefix="/search", tags=["search"])


@router.get("")
async def global_search(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_profile)],
    q: Annotated[str, Query(min_length=1, max_length=200, description="Search query")],
) -> dict[str, Any]:
    """Search the caller's tasks, goals, journal, and AI conversations.

    Response shape::

        {
          "data": {
            "groups": [
              {"category": "Tasks",
               "items": [{"id", "title", "subtitle", "category",
                          "icon", "status", "preview", "href",
                          "lastUpdated"}, ...]},
              ...
            ],
            "total": <int>
          }
        }
    """

    container = request.app.state.container
    service = SearchService(container.primary_store)
    result = await service.search(current_principal.profile_id, query=q)
    return ok(result)
