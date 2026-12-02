"""Supabase PostgREST-backed primary store."""

from __future__ import annotations

import builtins
import uuid
from collections.abc import Mapping
from datetime import UTC, date, datetime
from typing import Any, cast

from httpx import AsyncClient
from sqlalchemy import DateTime

from orovi.config import Settings
from orovi.infrastructure.storage.models_registry import TABLE_MODELS
from orovi.infrastructure.storage.table_store import TableStore


def _jsonable(record: Mapping[str, Any]) -> dict[str, Any]:
    """Convert ORM-native values into the JSON shape PostgREST expects.

    Callers build records with real ``uuid.UUID`` and ``datetime`` objects —
    that is the shape ``coerce_record`` produces for the SQLite adapter, and
    the two stores share one caller contract. But httpx serialises this dict
    with ``json.dumps``, which understands neither type, so posting a record
    containing a UUID raised ``TypeError: Object of type UUID is not JSON
    serializable`` and surfaced as a 500 on every such write.

    PostgREST speaks UUID strings and ISO-8601 timestamps, so normalise here
    at the wire boundary rather than requiring every service to remember.
    """

    normalised: dict[str, Any] = {}
    for key, value in record.items():
        if isinstance(value, uuid.UUID):
            normalised[key] = str(value)
        elif isinstance(value, (datetime, date)):
            normalised[key] = value.isoformat()
        else:
            normalised[key] = value
    return normalised


def _insert_defaults(table: str, record: Mapping[str, Any]) -> dict[str, Any]:
    """Apply ORM defaults that PostgREST cannot execute on Python's behalf.

    Alembic's original tables have NOT NULL columns with Python-only defaults.
    SQLite inserts run through SQLAlchemy; PostgREST inserts do not. Preserve
    explicit caller values while using the same UUID, timestamp and field
    defaults for both stores.
    """
    values = dict(record)
    model = TABLE_MODELS.get(table)
    if model is None:
        return values
    now = datetime.now(UTC)
    for column in model.__table__.columns:
        default = column.default
        if column.name in values or default is None:
            continue
        if default.is_scalar:
            values[column.name] = default.arg
        elif default.is_callable:
            values[column.name] = default.arg(None)
        elif (
            default.is_clause_element
            and isinstance(column.type, DateTime)
            and getattr(default.arg, "name", "") == "now"
        ):
            values[column.name] = now
    return values


class SupabaseTableStore(TableStore):
    """PostgREST-backed primary store for Supabase."""

    def __init__(self, settings: Settings, client: AsyncClient) -> None:
        self._url = f"{settings.supabase_url}/rest/v1"
        self._api_key = settings.supabase_anon_key or ""
        self._service_key = settings.supabase_service_role_key or ""
        self._client = client

    async def list(
        self,
        table: str,
        *,
        filters: Mapping[str, Any] | None = None,
        include_deleted: bool = False,
    ) -> list[dict[str, Any]]:
        params: dict[str, Any] = {"select": "*"}
        if (
            not include_deleted
            and table in TABLE_MODELS
            and hasattr(TABLE_MODELS[table], "deleted_at")
        ):
            params["deleted_at"] = "is.null"
        if filters:
            for key, value in filters.items():
                params[key] = "is.null" if value is None else f"eq.{value}"
        response = await self._client.get(
            f"{self._url}/{table}",
            params=params,
            headers={"apikey": self._api_key, "Authorization": f"Bearer {self._service_key}"},
        )
        response.raise_for_status()
        return cast(list[dict[str, Any]], response.json())

    async def list_bounded(
        self, table: str, *, filters: Mapping[str, Any], limit: int = 100
    ) -> builtins.list[dict[str, Any]]:
        params = {
            "select": "*",
            "limit": str(max(1, min(limit, 100))),
            "order": "updated_at.desc,id.desc",
            "deleted_at": "is.null",
        }
        params.update(
            {key: "is.null" if value is None else f"eq.{value}" for key, value in filters.items()}
        )
        response = await self._client.get(
            f"{self._url}/{table}",
            params=params,
            headers={"apikey": self._api_key, "Authorization": f"Bearer {self._service_key}"},
        )
        response.raise_for_status()
        return cast(list[dict[str, Any]], response.json())

    async def get(
        self, table: str, record_id: uuid.UUID, *, include_deleted: bool = False
    ) -> dict[str, Any] | None:
        params = {"select": "*", "id": f"eq.{record_id}", "limit": "1"}
        if (
            not include_deleted
            and table in TABLE_MODELS
            and hasattr(TABLE_MODELS[table], "deleted_at")
        ):
            params["deleted_at"] = "is.null"
        response = await self._client.get(
            f"{self._url}/{table}",
            params=params,
            headers={"apikey": self._api_key, "Authorization": f"Bearer {self._service_key}"},
        )
        response.raise_for_status()
        rows = response.json()
        return rows[0] if rows else None

    async def insert(self, table: str, record: dict[str, Any]) -> dict[str, Any]:
        response = await self._client.post(
            f"{self._url}/{table}",
            json=_jsonable(_insert_defaults(table, record)),
            headers={
                "apikey": self._api_key,
                "Authorization": f"Bearer {self._service_key}",
                "Prefer": "return=representation",
            },
        )
        response.raise_for_status()
        return cast(dict[str, Any], response.json()[0])

    async def update(
        self,
        table: str,
        record_id: uuid.UUID,
        record: dict[str, Any],
        *,
        where: Mapping[str, Any] | None = None,
    ) -> dict[str, Any] | None:
        params: dict[str, Any] = {"id": f"eq.{record_id}"}
        if where is not None:
            for key, value in where.items():
                params[key] = "is.null" if value is None else f"eq.{value}"
        # The Postgres trigger (bump_sync_version) automatically handles:
        # - sync_version bump (if not explicitly provided)
        # - updated_at update (if not explicitly provided)
        # - sync_status = 'pending'
        # We only pass through the caller's explicit fields.
        response = await self._client.patch(
            f"{self._url}/{table}",
            params=params,
            json=_jsonable(record),
            headers={
                "apikey": self._api_key,
                "Authorization": f"Bearer {self._service_key}",
                "Prefer": "return=representation",
            },
        )
        response.raise_for_status()
        rows = cast(list[dict[str, Any]], response.json())
        return rows[0] if rows else None

    async def delete(self, table: str, record_id: uuid.UUID) -> bool:
        """Soft-delete a row by stamping ``deleted_at``.

        The Postgres trigger (bump_sync_version) automatically handles:
        - sync_version bump (if not explicitly provided)
        - updated_at update (if not explicitly provided)
        - sync_status = 'pending'

        This is a single atomic PATCH — no GET + PATCH race window.
        """

        now = datetime.now(UTC).isoformat()
        response = await self._client.patch(
            f"{self._url}/{table}",
            params={"id": f"eq.{record_id}"},
            json={
                "deleted_at": now,
            },
            headers={
                "apikey": self._api_key,
                "Authorization": f"Bearer {self._service_key}",
                "Prefer": "return=representation",
            },
        )
        response.raise_for_status()
        rows = cast(list[dict[str, Any]], response.json())
        return bool(rows)

    async def purge(self, table: str, record_id: uuid.UUID) -> bool:
        response = await self._client.delete(
            f"{self._url}/{table}",
            params={"id": f"eq.{record_id}"},
            headers={
                "apikey": self._api_key,
                "Authorization": f"Bearer {self._service_key}",
                "Prefer": "return=representation",
            },
        )
        response.raise_for_status()
        return bool(response.json())

    async def task_workflow(
        self, action: str, task_id: uuid.UUID, owner_id: uuid.UUID, payload: dict[str, Any]
    ) -> dict[str, Any] | None:
        import json

        response = await self._client.post(
            f"{self._url}/rpc/orovi_task_workflow",
            headers={"apikey": self._api_key, "Authorization": f"Bearer {self._service_key}"},
            json={
                "p_action": action,
                "p_task": str(task_id),
                "p_owner": str(owner_id),
                "p_payload": json.loads(
                    json.dumps(
                        payload,
                        default=lambda value: (
                            value.isoformat() if isinstance(value, (datetime, date)) else str(value)
                        ),
                    )
                ),
            },
        )
        if response.status_code == 400 and "workflow:" in response.text:
            from orovi.infrastructure.storage.task_workflows import WorkflowError

            message = response.json().get("message", "workflow:conflict")
            raise WorkflowError(message.split("workflow:")[-1])
        response.raise_for_status()
        payload = response.json()
        if payload is not None and not isinstance(payload, dict):
            raise ValueError("Invalid task workflow response")
        return payload
