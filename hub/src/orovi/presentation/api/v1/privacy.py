"""Real privacy controls, owned-memory editing, and personal data export."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.encoders import jsonable_encoder
from pydantic import BaseModel

from orovi.application.security.principal import Principal
from orovi.application.services.preference_service import PreferenceService
from orovi.application.services.record_service import RecordService
from orovi.presentation.api.dependencies import get_current_profile
from orovi.presentation.api.responses import ok

router = APIRouter(prefix="/privacy", tags=["privacy"])
Auth = Annotated[Principal, Depends(get_current_profile)]
CATEGORIES = {
    "memories": ("ai_memory", "profile_id"),
    "journal": ("journal_entries", "profile_id"),
    "tasks": ("tasks", "owner_id"),
    "goals": ("goals", "profile_id"),
    "reading": ("books", "profile_id"),
    "conversations": ("ai_conversations", "profile_id"),
    "preferences": ("user_settings", "profile_id"),
    "focus": ("focus_sessions", "profile_id"),
    "calendar": ("calendar_events", "created_by_id"),
}


class PrivacyPatch(BaseModel):
    ai_memory_enabled: bool | None = None
    remember_conversations: bool | None = None
    remember_journal_entries: bool | None = None
    remember_reading_activity: bool | None = None
    remember_completed_tasks: bool | None = None
    remember_goals: bool | None = None
    private_conversations_default: bool | None = None
    incognito_sessions_enabled: bool | None = None
    temporary_chat_default: bool | None = None
    privacy_mode: Literal["standard", "private", "memory_disabled", "offline"] | None = None
    model_config = {"extra": "forbid"}


@router.get("/preferences")
async def preferences(request: Request, principal: Auth) -> Any:
    return ok(
        await PreferenceService(request.app.state.container.primary_store).privacy(
            principal.profile_id
        )
    )


@router.patch("/preferences")
async def patch_preferences(body: PrivacyPatch, request: Request, principal: Auth) -> Any:
    if (
        any(
            getattr(body, key) is True
            for key in (
                "private_conversations_default",
                "incognito_sessions_enabled",
                "temporary_chat_default",
            )
        )
        or body.privacy_mode == "offline"
    ):
        raise HTTPException(
            422, "Temporary conversations and offline mode are not available in this release."
        )
    service = PreferenceService(request.app.state.container.primary_store)
    await service.patch(principal.profile_id, {"privacy": body.model_dump(exclude_none=True)})
    return ok(await service.privacy(principal.profile_id))


def serialize_memory(row: dict[str, Any]) -> Any:
    value = row.get("value") or {}
    return {
        "id": str(row["id"]),
        "title": str(value.get("title", row["key"])),
        "description": str(value.get("description", value.get("text", ""))),
        "source": value.get("source")
        if value.get("source")
        in {"conversation", "journal", "reading", "task", "goal", "manual", "imported"}
        else "manual",
        "created_at": str(row["created_at"]),
        "last_used_at": str(row["last_accessed_at"]) if row.get("last_accessed_at") else None,
        "importance": min(1, max(0, row.get("importance", 5) / 10)),
        "reason": value.get("reason"),
        "tags": value.get("tags", []),
        "archived": bool(row.get("is_archived")),
    }


@router.get("/memories")
async def memories(request: Request, principal: Auth) -> Any:
    rows = await request.app.state.container.primary_store.list(
        "ai_memory", filters={"profile_id": principal.profile_id, "is_archived": False}
    )
    return ok([serialize_memory(row) for row in rows])


class MemoryPatch(BaseModel):
    title: str | None = None
    description: str | None = None
    tags: list[str] | None = None
    archived: bool | None = None
    model_config = {"extra": "forbid"}


async def owned_memory(request: Request, principal: Any, identity: Any) -> Any:
    store = request.app.state.container.primary_store
    row = await store.get("ai_memory", identity)
    if row is None or str(row["profile_id"]) != str(principal.profile_id):
        raise HTTPException(404, "Memory not found")
    return store, row


@router.patch("/memories/{identity}")
async def patch_memory(
    identity: uuid.UUID, body: MemoryPatch, request: Request, principal: Auth
) -> Any:
    store, row = await owned_memory(request, principal, identity)
    values = {**row.get("value", {}), **body.model_dump(exclude_none=True, exclude={"archived"})}
    patch: dict[str, Any] = {"value": values}
    if body.archived is not None:
        patch["is_archived"] = body.archived
    updated = await store.update(
        "ai_memory",
        identity,
        patch,
        where={"profile_id": principal.profile_id, "sync_version": row["sync_version"]},
    )
    if updated is None:
        raise HTTPException(409, "Memory changed. Reload before saving.")
    return ok(serialize_memory(updated))


@router.delete("/memories/{identity}")
async def delete_memory(identity: uuid.UUID, request: Request, principal: Auth) -> Any:
    store, row = await owned_memory(request, principal, identity)
    await store.purge("ai_memory", identity)
    erase_cache(request, {"ai_memory": [row]})
    return ok({"deleted": True})


async def owned_data(request: Request, principal: Any, *, include_deleted: Any = False) -> Any:
    store = request.app.state.container.primary_store
    data = {
        category: list(
            await store.list(
                table, filters={column: principal.profile_id}, include_deleted=include_deleted
            )
        )
        for category, (table, column) in CATEGORIES.items()
    }
    data["records"] = list(
        await store.list(
            "product_records",
            filters={"profile_id": principal.profile_id},
            include_deleted=include_deleted,
        )
    )
    return data


@router.get("/dashboard")
async def dashboard(request: Request, principal: Auth) -> Any:
    data = await owned_data(request, principal)
    return ok(
        {
            "categories": [
                {
                    "id": category,
                    "label": category.replace("_", " ").title(),
                    "count": len(rows),
                    "size_bytes": None,
                    "last_updated": max(
                        (str(row.get("updated_at", row.get("created_at"))) for row in rows),
                        default=None,
                    ),
                }
                for category, rows in data.items()
            ],
            "total_size_bytes": None,
            "ai_memory_count": len(data["memories"]),
            "storage_supported": False,
        }
    )


class ExportInput(BaseModel):
    scope: str = "all"
    format: Literal["json", "csv", "markdown", "pdf"] = "json"


@router.post("/exports", status_code=201)
async def export(body: ExportInput, request: Request, principal: Auth) -> Any:
    if body.format != "json":
        raise HTTPException(
            422, "This release exports complete personal data as JSON. Select JSON."
        )
    data = await owned_data(request, principal, include_deleted=True)
    scope = "memories" if body.scope == "ai_memory" else body.scope
    # Snapshots are omitted from exports, but remain in owned_data so
    # account-data deletion also erases previously generated snapshots.
    data["records"] = [
        row
        for row in data["records"]
        if row.get("kind") not in {"exports", "calendar_oauth", "ai_credentials"}
    ]
    if scope not in {"all", *data.keys()}:
        raise HTTPException(422, "Unknown export scope")
    data["records"] = [
        {
            **row,
            "payload": {
                key: value
                for key, value in row["payload"].items()
                if key not in {"tokens", "verifier", "state_hash"}
            },
        }
        if row.get("kind") == "calendar_connections"
        else row
        for row in data["records"]
    ]
    # Include owned children so an export can retain the full record,
    # rather than just parent titles and identifiers.
    relations = {
        "tasks": [
            ("subtasks", "task_id"),
            ("task_attachments", "task_id"),
            ("task_dependencies", "task_id"),
        ],
        "goals": [("goal_milestones", "goal_id")],
        "reading": [("book_notes", "book_id"), ("reading_sessions", "book_id")],
        "conversations": [("ai_messages", "conversation_id")],
    }
    store = request.app.state.container.primary_store
    for category, children in relations.items():
        if scope not in {"all", category}:
            continue
        for table, foreign_key in children:
            rows = []
            for parent in data[category]:
                rows.extend(
                    await store.list(
                        table, filters={foreign_key: parent["id"]}, include_deleted=True
                    )
                )
            if scope == "all":
                data[table] = rows
            else:
                # Scoped exports contain the parent and its children.
                data[category] = [
                    {
                        **parent,
                        table: [row for row in rows if str(row[foreign_key]) == str(parent["id"])],
                    }
                    for parent in data[category]
                ]
    content = jsonable_encoder(data if scope == "all" else {scope: data[scope]})
    records = RecordService(request.app.state.container.primary_store)
    return ok(
        await records.create(
            principal.profile_id,
            "exports",
            {
                "scope": scope,
                "format": "json",
                "status": "ready",
                "completed_at": datetime.now(UTC).isoformat(),
                "download_url": None,
                "size_bytes": None,
                "content": content,
            },
        )
    )


@router.get("/exports")
async def exports(request: Request, principal: Auth) -> Any:
    return ok(
        await RecordService(request.app.state.container.primary_store).list(
            principal.profile_id, "exports"
        )
    )


def erase_cache(request: Request, tables: Any) -> None:
    """Erase only selected row IDs from the local cache and pending outbox."""
    from orovi.infrastructure.database.models import SyncOutbox
    from orovi.infrastructure.storage.models_registry import resolve_model

    database = request.app.state.container.database
    with database.session() as session:
        for table, rows in tables.items():
            ids = [uuid.UUID(str(row["id"])) for row in rows]
            if ids:
                session.query(SyncOutbox).filter(
                    SyncOutbox.table_name == table, SyncOutbox.record_id.in_(ids)
                ).delete(synchronize_session=False)
                model = resolve_model(table)
                session.query(model).filter(model.__table__.c.id.in_(ids)).delete(
                    synchronize_session=False
                )
        session.commit()


@router.delete("/data/{scope}")
async def delete_data(scope: str, request: Request, principal: Auth) -> Any:
    scope = "memories" if scope == "ai_memory" else scope
    if scope not in {"all", *CATEGORIES.keys(), "records"}:
        raise HTTPException(422, "Unknown deletion scope")
    store = request.app.state.container.primary_store
    data = await owned_data(request, principal, include_deleted=True)
    selected = data if scope == "all" else {scope: data[scope]}
    tables = {
        CATEGORIES[k][0] if k in CATEGORIES else "product_records": rows
        for k, rows in selected.items()
    }
    children = {
        "tasks": [
            ("subtasks", "task_id"),
            ("task_attachments", "task_id"),
            ("task_dependencies", "task_id"),
        ],
        "goals": [("goal_milestones", "goal_id")],
        "books": [("book_notes", "book_id"), ("reading_sessions", "book_id")],
        "ai_conversations": [("ai_messages", "conversation_id")],
    }
    for table, rows in list(tables.items()):
        for child, foreign in children.get(table, []):
            child_rows = []
            for row in rows:
                child_rows.extend(
                    await store.list(child, filters={foreign: row["id"]}, include_deleted=True)
                )
            tables = {child: child_rows, **tables}
    for table, rows in tables.items():
        for row in rows:
            await store.purge(table, uuid.UUID(str(row["id"])))
    erase_cache(request, tables)
    return ok({"deleted": True, "scope": scope})


@router.get("/storage")
async def storage(request: Request, principal: Auth) -> Any:
    location = "cloud" if request.app.state.container.settings.uses_supabase else "local"
    return ok(
        {
            f"{key}_location": location
            for key in (
                "journal",
                "tasks",
                "goals",
                "reading",
                "ai_memory",
                "conversations",
                "preferences",
                "attachments",
            )
        }
    )
