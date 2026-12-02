"""Verify the production workflow RPC against a disposable PostgreSQL database."""

import json
import os
import uuid
from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url
from sqlalchemy.exc import DBAPIError

from orovi.infrastructure.database.migration_urls import normalize_migration_url
from orovi.infrastructure.database.models import Household, Profile, Task


@pytest.fixture
def connection():
    url = os.getenv("OROVI_TEST_POSTGRES_URL")
    if not url:
        pytest.skip("Set OROVI_TEST_POSTGRES_URL to a migrated scratch PostgreSQL database")
    parsed = make_url(url)
    assert parsed.host in {"localhost", "127.0.0.1"}
    assert parsed.database in {"orovi_ci", "orovi_release"}
    engine = create_engine(normalize_migration_url(url))
    with engine.connect() as conn:
        transaction = conn.begin()
        try:
            yield conn
        finally:
            transaction.rollback()
    engine.dispose()


def test_atomic_completion_dependencies_and_recurrence(connection):
    owner, household, action, blocker, following = [uuid.uuid4() for _ in range(5)]
    connection.execute(Household.__table__.insert().values(id=household, name="Scratch"))
    connection.execute(
        Profile.__table__.insert().values(
            id=owner,
            household_id=household,
            email="scratch@example.invalid",
            display_name="Scratch",
        )
    )
    for identity in (action, blocker):
        connection.execute(
            Task.__table__.insert().values(
                id=identity,
                owner_id=owner,
                created_by_id=owner,
                assigned_to_id=owner,
                household_id=household,
                title="Scratch task",
                task_type="personal",
            )
        )

    def rpc(kind, identity, payload, profile=owner):
        return connection.execute(
            text("SELECT public.orovi_task_workflow(:kind,:task,:owner,CAST(:payload AS jsonb))"),
            {"kind": kind, "task": identity, "owner": profile, "payload": json.dumps(payload)},
        ).scalar_one()

    assert rpc("dependencies", action, {"ids": [str(blocker)]})
    assert rpc("dependencies", action, {"ids": []}, uuid.uuid4()) is None
    for kind, identity, payload, expected in (
        ("dependencies", blocker, {"ids": [str(action)]}, "dependency_cycle"),
        ("complete", action, {"version": 1, "changes": {}, "next": None}, "task_blocked"),
    ):
        with pytest.raises(DBAPIError, match=expected), connection.begin_nested():
            rpc(kind, identity, payload)
    rpc("complete", blocker, {"version": 1, "changes": {}, "next": None})
    payload = {
        "version": 1,
        "changes": {},
        "next": {
            "id": str(following),
            "status": "pending",
            "progress_percent": 0,
            "completed_at": None,
            "deadline": (datetime.now(UTC) + timedelta(days=1)).isoformat(),
        },
        "subtasks": [{"title": "Next checklist", "sort_order": 0}],
    }
    assert rpc("complete", action, payload)["status"] == "completed"
    rpc("complete", action, payload)
    assert (
        connection.execute(
            text("select count(*) from tasks where id=:id"), {"id": following}
        ).scalar_one()
        == 1
    )
    assert (
        connection.execute(
            text("select count(*) from subtasks where task_id=:id and not is_completed"),
            {"id": following},
        ).scalar_one()
        == 1
    )


def test_workflow_rpc_is_backend_only(connection):
    for role, allowed in (("anon", False), ("authenticated", False), ("service_role", True)):
        assert (
            connection.execute(
                text(
                    "select has_function_privilege(:role, "
                    "'public.orovi_task_workflow(text,uuid,uuid,jsonb)', 'EXECUTE')"
                ),
                {"role": role},
            ).scalar_one()
            is allowed
        )


@pytest.mark.asyncio
async def test_journal_search_projection_and_ownership(connection):
    from types import SimpleNamespace

    from sqlalchemy.orm import Session

    from orovi.application.journal.journal_service import JournalService
    from orovi.infrastructure.database.models import JournalEntry

    profiles = [uuid.uuid4(), uuid.uuid4()]
    entries = []
    for index, owner in enumerate(profiles):
        household, entry_id = uuid.uuid4(), uuid.uuid4()
        connection.execute(Household.__table__.insert().values(id=household, name="Scratch"))
        connection.execute(
            Profile.__table__.insert().values(
                id=owner,
                household_id=household,
                email=f"journal-{index}@example.invalid",
                display_name="Scratch",
            )
        )
        connection.execute(
            JournalEntry.__table__.insert().values(
                id=entry_id,
                profile_id=owner,
                entry_date=datetime.now(UTC).date(),
                content=f"Private account {index} portfolio development evidence",
            )
        )
        entries.append(entry_id)
    assert connection.execute(
        text("select content_tsv is not null from journal_entries where id=:id"), {"id": entries[0]}
    ).scalar_one()
    service = JournalService(
        primary_store=None,
        database=SimpleNamespace(session=lambda: Session(bind=connection)),
    )
    hits = await service._search_postgres(profiles[0], "portfolio development", 20, None)
    assert [str(hit["entry_id"]) for hit in hits] == [str(entries[0])]
    # Search syntax and SQL-looking text stay query data, never executable SQL.
    await service._search_postgres(profiles[0], "portfolio'; SELECT 1; --", 20, None)
    before = connection.execute(
        text("select sync_version from journal_entries where id=:id"), {"id": entries[0]}
    ).scalar_one()
    connection.execute(
        text("update journal_entries set content=:content where id=:id"),
        {"content": "Completely different research", "id": entries[0]},
    )
    assert (
        connection.execute(
            text("select sync_version from journal_entries where id=:id"), {"id": entries[0]}
        ).scalar_one()
        == before + 1
    )
    assert await service._search_postgres(profiles[0], "portfolio", 20, None) == []
