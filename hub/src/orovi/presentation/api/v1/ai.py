"""AI FastAPI routes — /api/v1/ai/*.

Public surface (per ADR-010, ADR-012):

* ``POST /api/v1/ai/chat`` — non-streaming JSON by default,
  optional NDJSON streaming transport via ``stream=true`` in the
  body. The streaming variant does NOT use the standard ``ok()``
  envelope because streaming responses have no single ``data``
  object; clients parse line-by-line.
* ``GET ``/api/v1/ai/conversations`` — list the caller's
  conversations, newest first.
* ``GET ``/api/v1/ai/conversations/{id}`` — return the conversation
  plus its message list.
* ``GET ``/api/v1/ai/memory`` — list active memories.
* ``POST ``/api/v1/ai/memory`` — store a new memory row.
* ``POST ``/api/v1/ai/memory/{id}/archive`` — flip ``is_archived``.
* ``GET ``/api/v1/ai/summaries`` — list cached summaries.
* ``POST ``/api/v1/ai/summaries/generate`` — on-demand summary
  generation.
* ``GET ``/api/v1/ai/health`` — TTL-cached provider health.
* ``GET ``/api/v1/ai/models`` — list the configured cloud models.
* ``GET ``/api/v1/ai/settings`` — read the caller's AI settings
  (active model, temperature, max tokens, fallback models).
* ``PATCH /api/v1/ai/settings`` — update the caller's AI settings;
  the per-profile ``ai_settings`` row is created on first edit.

Authentication: ``get_current_principal`` accepts either Supabase
or hub device JWTs so devices and web/admin clients can both chat.
"""

from __future__ import annotations

import uuid
from collections.abc import AsyncIterator
from datetime import date as _date
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, StringConstraints

from orovi.application.dto.ai_dto import (
    AIHealthOut,
    AISettingsOut,
    AISettingsUpdateIn,
    BodyDoubleIn,
    BreakdownIn,
    ChatMessageOut,
    ChatRequestIn,
    ChatResponseOut,
    ChatStreamChunkOut,
    ConversationHistoryOut,
    ConversationOut,
    LowTechIn,
    MemoryCreateIn,
    MemoryEntryOut,
    ModelInfoOut,
    # Coach DTOs
    NextStepIn,
    PeriodLiteral,
    RoleLiteral,
    SummaryGenerateIn,
    SummaryOut,
)
from orovi.application.security.principal import Principal
from orovi.application.services.personal_ai import (
    PersonalAI,
    PersonalAIInput,
    PersonalSettings,
    personal_ai_service,
)
from orovi.infrastructure.ai.ai_types import (
    AIConfigError,
    AIInvalidResponseError,
    AITimeoutError,
    AIUnavailableError,
    ChatResponse,
    ChatStreamChunk,
)
from orovi.presentation.api.ai_limits import enforce_ai_rate_limit
from orovi.presentation.api.dependencies import get_current_principal
from orovi.presentation.api.responses import ok

router = APIRouter(prefix="/ai", tags=["ai"])

# Stable error codes for streaming failures (ADR-012): clients
# branch on error code, never on the message text.
_STREAMING_ERROR_CODE_MAP: dict[type, str] = {
    AIConfigError: "ai_config_error",
    AIInvalidResponseError: "ai_invalid_response",
    AIUnavailableError: "ai_unavailable",
    AITimeoutError: "ai_timeout",
}


def _serialize_conversation_message(message: dict[str, Any]) -> ChatMessageOut:
    return ChatMessageOut(
        id=uuid.UUID(str(message["id"])),
        conversation_id=uuid.UUID(str(message["conversation_id"])),
        role=_coerce_role(message.get("role")),
        content=message.get("content", ""),
        model=message.get("model"),
        prompt_tokens=message.get("prompt_tokens"),
        completion_tokens=message.get("completion_tokens"),
        token_count=message.get("token_count"),
        created_at=message.get("created_at"),
    )


def _coerce_role(value: object) -> RoleLiteral:
    """Cast a possibly-unknown role string to a ``RoleLiteral``."""

    role = str(value or "user")
    if role not in {"user", "assistant", "system"}:
        return "user"
    return role  # type: ignore[return-value]


def _serialize_conversation(convo: dict[str, Any]) -> ConversationOut:
    return ConversationOut(
        id=uuid.UUID(str(convo["id"])),
        profile_id=uuid.UUID(str(convo["profile_id"])),
        title=convo.get("title"),
        created_at=convo.get("created_at"),
        updated_at=convo.get("updated_at"),
    )


def _serialize_memory(row: dict[str, Any]) -> MemoryEntryOut:
    value = row.get("value") or {}
    if not isinstance(value, dict):
        value = {"text": str(value)}
    return MemoryEntryOut(
        id=uuid.UUID(str(row["id"])),
        profile_id=uuid.UUID(str(row["profile_id"])),
        category=row.get("category") or "note",
        key=row.get("key") or "",
        value=value,
        importance=int(row.get("importance") or 1),
        is_archived=bool(row.get("is_archived") or False),
        last_accessed_at=row.get("last_accessed_at"),
        created_at=row.get("created_at"),
    )


def _serialize_ai_settings(
    row: dict[str, Any],
    *,
    cloud_ai_enabled: bool = False,
    cloud_ai_default_model: str | None = None,
) -> AISettingsOut:
    """Render settings plus deployment-level cloud AI capability.

    The cloud API key is never serialized. Only the boolean capability and
    the configured model name are exposed so the client can present an
    honest choice without revealing provider credentials.
    """

    morning = row.get("morning_plan_time")
    temperature = row.get("temperature")
    max_tokens = row.get("max_tokens")
    return AISettingsOut(
        profile_id=uuid.UUID(str(row["profile_id"])),
        active_model=str(row.get("active_model") or ""),
        fallback_models=list(row.get("fallback_models") or []),
        temperature=float(temperature) if temperature is not None else 0.7,
        max_tokens=int(max_tokens) if max_tokens is not None else 4096,
        proactive_enabled=bool(row.get("proactive_enabled") or False),
        morning_plan_time=str(morning) if morning else None,
        cloud_ai_enabled=cloud_ai_enabled,
        cloud_ai_default_model=cloud_ai_default_model,
    )


def _serialize_summary(row: dict[str, Any]) -> SummaryOut:
    period_start = _parse_date(row.get("period_start"))
    period_end = _parse_date(row.get("period_end"))
    return SummaryOut(
        id=uuid.UUID(str(row["id"])),
        profile_id=uuid.UUID(str(row["profile_id"])),
        period_type=row.get("period_type", "daily"),
        period_start=period_start,
        period_end=period_end,
        content=row.get("content", ""),
        ai_model=row.get("ai_model", "unknown"),
        source_message_count=int(row.get("source_message_count") or 0),
        created_at=row.get("created_at"),
    )


def _serialize_coach_response(response: Any) -> dict[str, Any]:
    """Serialize a CoachResponse dataclass to a dict for the envelope."""
    from orovi.application.ai.coach.coach_service import CoachResponse

    if isinstance(response, CoachResponse):
        return {
            "content": response.content,
            "mode": response.mode.value if hasattr(response.mode, "value") else str(response.mode),
            "persona": response.persona.value
            if hasattr(response.persona, "value")
            else str(response.persona),
            "citations": response.citations,
            "next_action": response.next_action,
            "generated_at": response.generated_at.isoformat() if response.generated_at else None,
            "next_proactive_at": response.next_proactive_at.isoformat()
            if response.next_proactive_at
            else None,
        }
    # Fallback for dict-like
    return response if isinstance(response, dict) else response.model_dump(mode="json")


def _parse_date(value: object) -> _date:
    if isinstance(value, _date):
        return value
    if not value:
        return _date.today()
    return _date.fromisoformat(str(value))


def _serialize_response(
    response: ChatResponse,
    conversation_id: uuid.UUID | None,
) -> ChatResponseOut:
    return ChatResponseOut(
        conversation_id=conversation_id or uuid.UUID(int=0),
        model=response.model,
        message=ChatMessageOut(
            id=uuid.uuid4(),
            conversation_id=conversation_id or uuid.UUID(int=0),
            role=_coerce_role(response.message.role),
            content=response.message.content,
            model=response.model,
            prompt_tokens=response.prompt_eval_count,
            completion_tokens=response.eval_count,
        ),
        prompt_eval_count=response.prompt_eval_count,
        eval_count=response.eval_count,
        total_duration_ns=response.total_duration_ns,
    )


def _final_chunk_to_out(
    chunk: ChatStreamChunk,
    conversation_id: uuid.UUID | None,
) -> ChatStreamChunkOut:
    if chunk.response is not None:
        return ChatStreamChunkOut(
            done=True,
            response=_serialize_response(chunk.response, conversation_id),
        )
    return ChatStreamChunkOut(done=chunk.done, error=chunk.error)


def _delta_chunk_to_out(chunk: ChatStreamChunk) -> ChatStreamChunkOut:
    """Intermediate chunks: never carry ``conversation_id`` so the
    fabrication-path bug from the round-3 review cannot reappear.
    Clients only trust ``conversation_id`` on the final chunk.
    """

    return ChatStreamChunkOut(done=False, delta=chunk.delta)


# ---------------------------------------------------------------------
# Router
# ---------------------------------------------------------------------


@router.post("/chat", dependencies=[Depends(enforce_ai_rate_limit)])
async def ai_chat(
    request: Request,
    body: ChatRequestIn,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
) -> Any:
    """Chat endpoint. ``stream=true`` (default) emits NDJSON;
    ``stream=false`` returns a single JSON response wrapped in the
    standard envelope. Raises ``HTTPException`` on AI provider
    failures; clients receive the standard envelope automatically.
    """

    container = request.app.state.container
    profile_id = current_principal.profile_id
    ai_service = await personal_ai_service(container, profile_id)

    if body.stream:

        async def stream_ndjson() -> AsyncIterator[bytes]:
            try:
                async for chunk in ai_service.stream_chat(
                    profile_id,
                    user_message=body.user_message,
                    conversation_id=body.conversation_id,
                ):
                    if chunk.done and chunk.response is not None:
                        # The service attaches the real conversation id
                        # to the final chunk; fall back to the all-zero
                        # sentinel only if it somehow got lost.
                        out = _final_chunk_to_out(chunk, chunk.conversation_id)
                    elif chunk.done and chunk.error is not None:
                        out = ChatStreamChunkOut(done=True, error=chunk.error)
                    else:
                        out = _delta_chunk_to_out(chunk)
                    yield (out.model_dump_json() + "\n").encode("utf-8")
            except (
                AIConfigError,
                AIInvalidResponseError,
                AIUnavailableError,
                AITimeoutError,
            ) as exc:
                # Map the bound exception to the ADR-012 stable code so
                # the terminal chunk's error field matches the envelope
                # codes emitted by every non-streaming failure path.
                code = _STREAMING_ERROR_CODE_MAP.get(type(exc), "ai_error")
                err = ChatStreamChunkOut(done=True, error=code)
                yield (err.model_dump_json() + "\n").encode("utf-8")
            except Exception:  # noqa: BLE001 — boundary-safe orovi
                err = ChatStreamChunkOut(done=True, error="ai_unexpected_error")
                yield (err.model_dump_json() + "\n").encode("utf-8")

        return StreamingResponse(stream_ndjson(), media_type="application/x-ndjson")

    try:
        response = await ai_service.chat(
            profile_id,
            user_message=body.user_message,
            conversation_id=body.conversation_id,
        )
    except (AIConfigError, AIInvalidResponseError, AIUnavailableError, AITimeoutError) as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={"code": "ai_unavailable", "message": "AI provider unavailable"},
        ) from exc
    conversations = await ai_service.list_conversations(profile_id, limit=1)
    conversation_id = uuid.UUID(str(conversations[0]["id"])) if conversations else None
    payload = _serialize_response(response, conversation_id)
    return ok(payload.model_dump(mode="json"))


@router.get("/conversations")
async def list_conversations(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
) -> dict[str, Any]:
    container = request.app.state.container
    conversations = await container.ai_service.list_conversations(
        current_principal.profile_id, limit=limit
    )
    return ok([_serialize_conversation(c).model_dump(mode="json") for c in conversations])


@router.get("/conversations/{conversation_id}")
async def get_conversation(
    conversation_id: uuid.UUID,
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
) -> dict[str, Any]:
    container = request.app.state.container
    convo = await container.ai_service._conversations.get_conversation(conversation_id)
    if convo is None or str(convo.get("profile_id", "")) != str(current_principal.profile_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={
                "code": "conversation_not_found",
                "message": "Conversation not found",
            },
        )
    messages = await container.ai_service.get_conversation_messages(conversation_id, limit=limit)
    payload = ConversationHistoryOut(
        conversation=_serialize_conversation(convo),
        messages=[_serialize_conversation_message(m) for m in messages],
    )
    return ok(payload.model_dump(mode="json"))


class ConversationRenameIn(BaseModel):
    title: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]


@router.patch("/conversations/{conversation_id}")
async def rename_conversation(
    conversation_id: uuid.UUID,
    body: ConversationRenameIn,
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
) -> dict[str, Any]:
    try:
        row = await request.app.state.container.conversation_service.rename(
            current_principal.profile_id,
            conversation_id,
            body.title,
        )
    except KeyError as exc:
        raise HTTPException(
            404, detail={"code": "conversation_not_found", "message": "Conversation not found"}
        ) from exc
    if row is None:
        raise HTTPException(
            409,
            detail={
                "code": "conversation_changed",
                "message": "Conversation changed. Reload and try again.",
            },
        )
    return ok(_serialize_conversation(row).model_dump(mode="json"))


@router.delete("/conversations/{conversation_id}")
async def delete_conversation(
    conversation_id: uuid.UUID,
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
) -> dict[str, Any]:
    try:
        deleted = await request.app.state.container.conversation_service.delete(
            current_principal.profile_id,
            conversation_id,
        )
    except KeyError as exc:
        raise HTTPException(
            404, detail={"code": "conversation_not_found", "message": "Conversation not found"}
        ) from exc
    return ok({"deleted": deleted})


@router.get("/memory")
async def list_memories(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
    include_archived: Annotated[bool, Query()] = False,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
) -> dict[str, Any]:
    container = request.app.state.container
    rows = await container.ai_service.list_memories(
        current_principal.profile_id, include_archived=include_archived, limit=limit
    )
    return ok([_serialize_memory(r).model_dump(mode="json") for r in rows])


@router.post("/memory", status_code=status.HTTP_201_CREATED)
async def store_memory(
    body: MemoryCreateIn,
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
) -> dict[str, Any]:
    container = request.app.state.container
    row = await container.ai_service.store_memory(
        current_principal.profile_id,
        category=body.category,
        key=body.key,
        value=body.value,
        importance=body.importance,
    )
    return ok(_serialize_memory(row).model_dump(mode="json"))


@router.post("/memory/{memory_id}/archive", status_code=status.HTTP_200_OK)
async def archive_memory(
    memory_id: uuid.UUID,
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
) -> dict[str, Any]:
    container = request.app.state.container
    row = await container.ai_service.archive_memory(memory_id, current_principal.profile_id)
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "memory_not_found", "message": "Memory not found"},
        )
    return ok(_serialize_memory(row).model_dump(mode="json"))


@router.get("/summaries")
async def list_summaries(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
    period_type: Annotated[
        PeriodLiteral | None,
        Query(description="Filter by daily, weekly, or monthly"),
    ] = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
) -> dict[str, Any]:
    container = request.app.state.container
    cast_period: PeriodLiteral | None = (
        period_type if period_type in {"daily", "weekly", "monthly"} else None
    )
    rows = await container.ai_service.list_summaries(
        current_principal.profile_id,
        period_type=cast_period,
        limit=limit,
    )
    return ok([_serialize_summary(r).model_dump(mode="json") for r in rows])


@router.post(
    "/summaries/generate",
    dependencies=[Depends(enforce_ai_rate_limit)],
    status_code=status.HTTP_201_CREATED,
)
async def generate_summary(
    body: SummaryGenerateIn,
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
) -> dict[str, Any]:
    container = request.app.state.container
    period_end_d = body.period_end or body.period_start
    try:
        service = await personal_ai_service(container, current_principal.profile_id)
        row = await service.get_or_generate_summary(
            current_principal.profile_id,
            period_type=body.period_type,
            period_start=body.period_start,
            period_end=period_end_d,
            model=body.model,
        )
    except (AIConfigError, AIInvalidResponseError, AIUnavailableError, AITimeoutError) as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={"code": "ai_unavailable", "message": "AI provider unavailable"},
        ) from exc
    return ok(_serialize_summary(row).model_dump(mode="json"))


@router.get("/health")
async def ai_health(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
) -> dict[str, Any]:
    container = request.app.state.container
    personal = PersonalAI(container)
    row = await personal.active(current_principal.profile_id)
    status_obj = (
        await personal.provider(row).health() if row else await container.ai_health_cache.get()
    )
    payload = AIHealthOut(
        reachable=bool(row["payload"].get("verified_at")) if row else status_obj.reachable,
        active_model=status_obj.active_model,
        models_available=status_obj.models_available,
        last_checked_at=status_obj.last_checked_at,
        error=(
            "Key saved; test the connection in AI settings."
            if row and not row["payload"].get("verified_at")
            else status_obj.error
        ),
    )
    return ok(payload.model_dump(mode="json"))


@router.get("/models")
async def ai_models(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
) -> dict[str, Any]:
    container = request.app.state.container
    personal = PersonalAI(container)
    row = await personal.active(current_principal.profile_id)
    provider = personal.provider(row) if row else container.ai_provider
    models = await provider.list_models()
    payload = [
        ModelInfoOut(name=m.name, size_bytes=m.size_bytes, family=m.family).model_dump(mode="json")
        for m in models
    ]
    return ok(payload)


@router.get("/settings")
async def get_ai_settings(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
) -> dict[str, Any]:
    container = request.app.state.container
    row = await container.ai_settings_service.get_or_default(current_principal.profile_id)
    personal = await PersonalAI(container).active(current_principal.profile_id)
    if personal:
        row = await PersonalSettings(container.ai_settings_service, personal).get_or_default(
            current_principal.profile_id
        )
    return ok(
        _serialize_ai_settings(
            row,
            cloud_ai_enabled=(bool(personal) and not container.settings.ai_disabled)
            or container.cloud_ai_available(),
            cloud_ai_default_model=(
                personal["payload"]["model"]
                if personal
                else container.settings.cloud_ai_default_model
                if container.cloud_ai_available()
                else None
            ),
        ).model_dump(mode="json")
    )


@router.patch("/settings")
async def update_ai_settings(
    body: AISettingsUpdateIn,
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
) -> dict[str, Any]:
    container = request.app.state.container
    personal = await PersonalAI(container).active(current_principal.profile_id)
    effective_model = (
        f"cloud:{personal['payload']['model']}"
        if personal
        else container.settings.ai_default_active_model
    )
    if body.active_model and body.active_model != effective_model:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "ai_model_unavailable",
                "message": "Choose the configured cloud model. Local AI is no longer supported.",
            },
        )
    if body.fallback_models:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "ai_model_unavailable",
                "message": "Fallback models are not configured",
            },
        )
    if body.active_model and not (personal or container.cloud_ai_available()):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "cloud_ai_not_configured", "message": "Cloud AI is not configured"},
        )
    row = await container.ai_settings_service.update(
        current_principal.profile_id,
        active_model=body.active_model,
        temperature=body.temperature,
        max_tokens=body.max_tokens,
        fallback_models=body.fallback_models,
        proactive_enabled=body.proactive_enabled,
    )
    if personal:
        row = await PersonalSettings(container.ai_settings_service, personal).get_or_default(
            current_principal.profile_id
        )
    return ok(
        _serialize_ai_settings(
            row,
            cloud_ai_enabled=(bool(personal) and not container.settings.ai_disabled)
            or container.cloud_ai_available(),
            cloud_ai_default_model=(
                personal["payload"]["model"]
                if personal
                else container.settings.cloud_ai_default_model
                if container.cloud_ai_available()
                else None
            ),
        ).model_dump(mode="json")
    )


@router.get("/key")
async def personal_key_status(
    request: Request, principal: Annotated[Principal, Depends(get_current_principal)]
) -> Any:
    return ok(await PersonalAI(request.app.state.container).status(principal.profile_id))


@router.put("/key")
async def save_personal_key(
    body: PersonalAIInput,
    request: Request,
    principal: Annotated[Principal, Depends(get_current_principal)],
) -> Any:
    return ok(await PersonalAI(request.app.state.container).save(principal.profile_id, body))


@router.delete("/key")
async def remove_personal_key(
    request: Request,
    principal: Annotated[Principal, Depends(get_current_principal)],
    revision: int = Query(ge=0),
) -> Any:
    return ok(await PersonalAI(request.app.state.container).remove(principal.profile_id, revision))


@router.post("/key/test", dependencies=[Depends(enforce_ai_rate_limit)])
async def test_personal_key(
    request: Request, principal: Annotated[Principal, Depends(get_current_principal)]
) -> Any:
    try:
        return ok(await PersonalAI(request.app.state.container).test(principal.profile_id))
    except (AIConfigError, AIInvalidResponseError, AIUnavailableError, AITimeoutError):
        raise HTTPException(
            503, "Connection test failed. Check your key, model, quota, and provider availability."
        ) from None


# =========================================================================
# AI Coach — Proactive & Persona-Aware Endpoints
# =========================================================================


@router.post("/briefing/morning", dependencies=[Depends(enforce_ai_rate_limit)])
async def morning_briefing(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
) -> dict[str, Any]:
    """Proactive morning briefing: 3 priorities, 1 focus block, 1 next action."""
    container = request.app.state.container
    coach_service = container.coach_service
    if coach_service is None:
        raise HTTPException(503, "Coach service not available")
    response = await coach_service.morning_briefing(current_principal.profile_id)
    return ok(_serialize_coach_response(response))


@router.post("/briefing/weekly", dependencies=[Depends(enforce_ai_rate_limit)])
async def weekly_review(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
) -> dict[str, Any]:
    """Weekly review: completed tasks, goal progress, insights, next week focus."""
    container = request.app.state.container
    coach_service = container.coach_service
    if coach_service is None:
        raise HTTPException(503, "Coach service not available")
    response = await coach_service.weekly_review(current_principal.profile_id)
    return ok(_serialize_coach_response(response))


@router.post("/coach/next-step", dependencies=[Depends(enforce_ai_rate_limit)])
async def coach_next_step(
    body: NextStepIn,
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
) -> dict[str, Any]:
    """Single clear next action for time-poor users. Optional goal focus."""
    container = request.app.state.container
    coach_service = container.coach_service
    if coach_service is None:
        raise HTTPException(503, "Coach service not available")
    goal_id = body.goal_id
    response = await coach_service.next_step(current_principal.profile_id, goal_id)
    return ok(_serialize_coach_response(response))


@router.post("/coach/breakdown", dependencies=[Depends(enforce_ai_rate_limit)])
async def coach_breakdown(
    body: BreakdownIn,
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
) -> dict[str, Any]:
    """Break a task into 5 micro-steps (ADHD-friendly)."""
    container = request.app.state.container
    coach_service = container.coach_service
    if coach_service is None:
        raise HTTPException(503, "Coach service not available")
    response = await coach_service.breakdown_task(current_principal.profile_id, body.task_title)
    return ok(_serialize_coach_response(response))


@router.post("/coach/body-double", dependencies=[Depends(enforce_ai_rate_limit)])
async def coach_body_double(
    body: BodyDoubleIn,
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
) -> dict[str, Any]:
    """Start a body doubling session: 'I'll stay here while you work for 25 min'."""
    container = request.app.state.container
    coach_service = container.coach_service
    if coach_service is None:
        raise HTTPException(503, "Coach service not available")
    response = await coach_service.body_double_session(
        current_principal.profile_id,
        duration_minutes=body.duration_minutes,
        task_context=body.task_context,
    )
    return ok(_serialize_coach_response(response))


@router.get("/coach/stuck-nudge", dependencies=[Depends(enforce_ai_rate_limit)])
async def coach_stuck_nudge(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
) -> dict[str, Any]:
    """Detect if user is stuck (long focus session, no progress) and nudge."""
    container = request.app.state.container
    coach_service = container.coach_service
    if coach_service is None:
        raise HTTPException(503, "Coach service not available")
    response = await coach_service.stuck_nudge(current_principal.profile_id)
    if response is None:
        return ok({"stuck": False})
    return ok(_serialize_coach_response(response))


@router.get("/coach/celebrate", dependencies=[Depends(enforce_ai_rate_limit)])
async def coach_celebrate(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
) -> dict[str, Any]:
    """Detect milestone (goal 80%+, task streak) and celebrate."""
    container = request.app.state.container
    coach_service = container.coach_service
    if coach_service is None:
        raise HTTPException(503, "Coach service not available")
    response = await coach_service.celebrate_progress(current_principal.profile_id)
    if response is None:
        return ok({"milestone": False})
    return ok(_serialize_coach_response(response))


@router.post("/coach/low-tech", dependencies=[Depends(enforce_ai_rate_limit)])
async def coach_low_tech(
    body: LowTechIn,
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
) -> dict[str, Any]:
    """Low-tech mode: 'What should I do now?' → one plain answer."""
    container = request.app.state.container
    coach_service = container.coach_service
    if coach_service is None:
        raise HTTPException(503, "Coach service not available")
    response = await coach_service.low_tech_simple(current_principal.profile_id, body.question)
    return ok(_serialize_coach_response(response))


@router.get("/context")
async def ai_context_summary(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
) -> dict[str, Any]:
    """Current context summary for UI: priorities, goals, focus, health."""
    container = request.app.state.container
    coach_service = container.coach_service
    if coach_service is None:
        raise HTTPException(503, "Coach service not available")
    summary = await coach_service.get_context_summary(current_principal.profile_id)
    return ok(summary)


# =========================================================================
# Proactive Scheduler & Persona Endpoints
# =========================================================================


@router.get("/persona")
async def get_user_persona(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
) -> dict[str, Any]:
    """Get the user's detected AI persona (low_tech, adhd, time_poor, achievement, standard)."""
    container = request.app.state.container
    coach_service = container.coach_service
    if coach_service is None:
        raise HTTPException(503, "Coach service not available")
    context = await coach_service.get_context_summary(current_principal.profile_id)
    return ok({"persona": context.get("persona", "standard")})


@router.post("/proactive/run", dependencies=[Depends(enforce_ai_rate_limit)])
async def run_proactive_checks(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
) -> dict[str, Any]:
    """Manually run proactive checks for the current user (for testing)."""
    container = request.app.state.container
    scheduler = container.proactive_scheduler
    if scheduler is None:
        raise HTTPException(503, "Proactive scheduler not available")
    from datetime import UTC, datetime

    triggers = await scheduler.evaluate_all_users(datetime.now(UTC))
    user_triggers = [t for t in triggers if t.profile_id == current_principal.profile_id]
    results = []
    for trigger in user_triggers:
        response = await scheduler.deliver_trigger(trigger)
        if response:
            await scheduler.record_trigger_fired(trigger)
            results.append(
                {
                    "trigger_type": trigger.trigger_type,
                    "delivered": True,
                    "response": _serialize_coach_response(response)
                    if hasattr(response, "content")
                    else response,
                }
            )
        else:
            results.append(
                {
                    "trigger_type": trigger.trigger_type,
                    "delivered": False,
                }
            )
    return ok({"triggers_checked": len(user_triggers), "results": results})


@router.post("/proactive/run-all", dependencies=[Depends(enforce_ai_rate_limit)])
async def run_proactive_checks_all(
    request: Request,
    current_principal: Annotated[Principal, Depends(get_current_principal)],
) -> dict[str, Any]:
    """Run proactive checks for ALL users (admin/cron endpoint)."""
    container = request.app.state.container
    scheduler = container.proactive_scheduler
    if scheduler is None:
        raise HTTPException(503, "Proactive scheduler not available")
    from datetime import UTC, datetime

    triggers = await scheduler.evaluate_all_users(datetime.now(UTC))
    results = []
    for trigger in triggers:
        response = await scheduler.deliver_trigger(trigger)
        if response:
            await scheduler.record_trigger_fired(trigger)
            results.append(
                {
                    "profile_id": str(trigger.profile_id),
                    "trigger_type": trigger.trigger_type,
                    "delivered": True,
                }
            )
        else:
            results.append(
                {
                    "profile_id": str(trigger.profile_id),
                    "trigger_type": trigger.trigger_type,
                    "delivered": False,
                }
            )
    return ok({"total_triggers": len(triggers), "results": results})
