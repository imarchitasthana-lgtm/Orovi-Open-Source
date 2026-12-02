"""Unit tests for LocalTableStore CRUD + sync semantics."""

from __future__ import annotations

import uuid
from pathlib import Path

import pytest

from orovi.infrastructure.database.engine import Database
from orovi.infrastructure.storage.local_table_store import LocalTableStore


@pytest.fixture
def store(tmp_path: Path) -> LocalTableStore:
    db = Database(f"sqlite:///{tmp_path / 'store.db'}")
    db.create_tables()
    return LocalTableStore(db)


def _household_id() -> uuid.UUID:
    return uuid.uuid4()


def _build_profile_record(
    hh: uuid.UUID, pid: uuid.UUID | None = None, *, email: str = "u@example.com"
) -> dict[str, object]:
    return {
        "id": pid or uuid.uuid4(),
        "email": email,
        "display_name": "User",
        "role": "member",
        "household_id": hh,
        "timezone": "UTC",
        "locale": "en-US",
    }


async def _insert_household(store: LocalTableStore, hh: uuid.UUID) -> None:
    await store.insert("households", {"id": hh, "name": "Household"})


@pytest.mark.asyncio
async def test_insert_then_get_round_trip(store: LocalTableStore) -> None:
    hh = _household_id()
    await _insert_household(store, hh)

    record = await store.insert("profiles", _build_profile_record(hh, email="alice@example.com"))
    fetched = await store.get("profiles", uuid.UUID(str(record["id"])))
    assert fetched is not None
    assert fetched["email"] == "alice@example.com"


@pytest.mark.asyncio
async def test_list_filters_by_column(store: LocalTableStore) -> None:
    hh = _household_id()
    await _insert_household(store, hh)

    await store.insert("profiles", _build_profile_record(hh, email="a@example.com"))
    await store.insert("profiles", _build_profile_record(hh, email="b@example.com"))

    rows = await store.list("profiles", filters={"household_id": hh})
    assert len(rows) == 2


@pytest.mark.asyncio
async def test_update_flips_sync_status_and_bumps_version(store: LocalTableStore) -> None:
    hh = _household_id()
    await _insert_household(store, hh)

    record = await store.insert("profiles", _build_profile_record(hh))
    pid = uuid.UUID(str(record["id"]))

    updated = await store.update("profiles", pid, {"display_name": "Renamed"})
    assert updated is not None
    assert updated["display_name"] == "Renamed"
    # SyncMixin defaults: inserted with sync_status='pending', version=1.
    # After update, version should bump and status stays pending.
    assert updated["sync_version"] >= 2
    assert updated["sync_status"] == "pending"


@pytest.mark.asyncio
async def test_delete_soft_deletes_and_excludes_from_get_and_list(
    store: LocalTableStore,
) -> None:
    hh = _household_id()
    await _insert_household(store, hh)

    record = await store.insert("profiles", _build_profile_record(hh))
    pid = uuid.UUID(str(record["id"]))

    deleted = await store.delete("profiles", pid)
    assert deleted is True

    assert await store.get("profiles", pid) is None
    rows = await store.list("profiles", filters={"household_id": hh})
    assert rows == []


@pytest.mark.asyncio
async def test_insert_coerces_string_uuid(store: LocalTableStore) -> None:
    """Public API in the TableStore is dict-friendly – string UUIDs must work."""

    hh_str = str(_household_id())
    pid = uuid.uuid4()

    record = await store.insert(
        "profiles",
        {
            "id": pid,
            "email": "x@example.com",
            "display_name": "User",
            "role": "member",
            "household_id": hh_str,  # string form on purpose
            "timezone": "UTC",
            "locale": "en-US",
        },
    )
    assert isinstance(record["household_id"], uuid.UUID)
    assert str(record["household_id"]) == hh_str
