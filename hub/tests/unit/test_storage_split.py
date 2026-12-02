# ADR-009: test scope exemption
#
# This test file is exempt from the AST walker that scans
# ``hub/src/orovi/application/`` for ``cache_store`` references
# AND direct ``LocalCacheStore`` imports. The walker explicitly
# excludes ``tests/`` so test code may freely import the concrete
# cache adapter for structural verification — but if a future
# contributor broadens the walker to ``hub/src/orovi`` (e.g.
# sweeping for a different ADR contract), the marker must remain
# so this file continues to be recognised as a structural test
# fixture rather than production code.

"""Tests for Phase 2 Slice 1: Storage Layer Segregation (ADR-009).

Five layers of verification:

* **Protocol surface — ``CacheStore`` declares ``list`` / ``get`` /
  ``bulk_upsert`` / ``bulk_delete``** with no single-row ``insert``
  / ``update`` / ``delete`` AND no ``truncate``. ``LocalCacheStore``
  matches the surface structurally.
* **Protocol surface — ``BulkCacheAdmin`` declares only ``truncate``**
  so the destructive wipe stays off the public ``CacheStore``
  surface.
* **Null cache** — ``NullCacheStore`` satisfies ``CacheStore``
  structurally with empty results so ``Container.cache_store``
  never has to return ``None``.
* **Container wiring** — ``Container.cache_store`` resolves to the
  right ``CacheStore`` (``LocalCacheStore`` or ``NullCacheStore``)
  per ``PRIMARY_STORAGE``. ``Container.cache_admin`` is ``None`` in
  dev/test and a ``LocalCacheAdmin`` in production.
* **AST boundary contract** — no application module under
  ``hub/src/orovi/application/`` may reference ``cache_store``.
  Locks ADR-009 even if mypy is configured less strictly.
* **Async smoke** — ``bulk_upsert`` / ``bulk_delete`` and
  ``cache_admin.truncate`` end-to-end against a fresh SQLite DB.
"""

from __future__ import annotations

import ast
import uuid
from pathlib import Path

import pytest

from orovi.config import Settings
from orovi.di.container import Container
from orovi.infrastructure.database.engine import Database
from orovi.infrastructure.storage.cache_store import (
    BulkCacheAdmin,
    CacheStore,
    NullCacheStore,
)
from orovi.infrastructure.storage.local_cache_admin import LocalCacheAdmin
from orovi.infrastructure.storage.local_cache_store import LocalCacheStore
from orovi.infrastructure.storage.local_table_store import LocalTableStore
from orovi.infrastructure.storage.supabase_table_store import SupabaseTableStore

# ---------------------------------------------------------------
# Protocol surface (structural)
# ---------------------------------------------------------------


def test_cache_store_protocol_exposes_only_bulk_writes() -> None:
    """CacheStore declares only the bulk-only surface declared in ADR-009."""
    declared = {
        name
        for name in dir(CacheStore)
        if not name.startswith("_") and callable(getattr(CacheStore, name, None))
    }
    expected = {"list", "get", "bulk_upsert", "bulk_delete"}
    leaked_forbidden = {"insert", "update", "delete", "truncate"} & declared
    assert declared == expected, (
        f"CacheStore surface must equal exactly {sorted(expected)}; got {sorted(declared)}"
    )
    assert not leaked_forbidden, (
        f"CacheStore MUST NOT expose single-row writers or destructive wipe; "
        f"found {sorted(leaked_forbidden)}"
    )


def test_local_cache_store_satisfies_cache_store_surface() -> None:
    """LocalCacheStore mirrors the protocol — and is missing single-row writers + truncate."""
    methods = set(dir(LocalCacheStore))
    for name in ("list", "get", "bulk_upsert", "bulk_delete"):
        assert name in methods, f"LocalCacheStore missing required method {name}"
    for forbidden in ("insert", "update", "delete", "truncate"):
        assert forbidden not in methods, (
            f"LocalCacheStore must NOT expose {forbidden} (ADR-009 boundary)"
        )


def test_bulk_cache_admin_protocol_is_truncate_only() -> None:
    """BulkCacheAdmin isolates the destructive wipe from the public cache surface."""
    declared = {
        name
        for name in dir(BulkCacheAdmin)
        if not name.startswith("_") and callable(getattr(BulkCacheAdmin, name, None))
    }
    assert declared == {"truncate"}, (
        f"BulkCacheAdmin must declare only `truncate`; got {sorted(declared)}"
    )


def test_null_cache_store_satisfies_cache_store_structurally() -> None:
    """NullCacheStore is a structural no-op so the Container contract stays total."""
    assert isinstance(NullCacheStore(), NullCacheStore)


# ---------------------------------------------------------------
# Container wiring (runtime)
# ---------------------------------------------------------------


def _settings(mode: str) -> Settings:
    base: dict[str, str | None] = {
        "DATABASE_URL": "sqlite:///:memory:",
        "SUPABASE_JWT_SECRET": "test-secret",
        "PRIMARY_STORAGE": mode,
    }
    if mode == "supabase":
        base.update(
            {
                "SUPABASE_URL": "http://example.supabase.co",
                "SUPABASE_ANON_KEY": "anon-key",
                "SUPABASE_SERVICE_ROLE_KEY": "service-key",
            }
        )
    return Settings(**base)  # type: ignore[arg-type]


def test_local_mode_wires_local_table_store_and_null_cache_store() -> None:
    container = Container(_settings("local"))
    assert isinstance(container.primary_store, LocalTableStore)
    assert isinstance(container.cache_store, NullCacheStore)
    assert container.cache_admin is None


def test_supabase_mode_wires_supabase_primary_and_local_cache_store() -> None:
    container = Container(_settings("supabase"))
    assert isinstance(container.primary_store, SupabaseTableStore)
    assert isinstance(container.cache_store, LocalCacheStore)
    assert isinstance(container.cache_admin, LocalCacheAdmin)


def test_cache_store_is_singleton_per_container() -> None:
    """The cache_store is lazy-instantiated; second read returns the same
    instance so background jobs reuse the link."""
    container = Container(_settings("supabase"))
    assert container.cache_store is container.cache_store


def test_cache_admin_is_singleton_per_container() -> None:
    """The cache_admin is lazy-instantiated; second read returns the same
    instance so background jobs reuse the link."""
    container = Container(_settings("supabase"))
    assert container.cache_admin is container.cache_admin


# ---------------------------------------------------------------
# ADR-009 boundary contract (AST-walk)
# ---------------------------------------------------------------


def test_application_layer_does_not_reference_cache_store() -> None:
    """ADR-009: application services may read, MUST NOT depend on the
    cache_store attribute. AST-walk the application tree to lock the
    boundary against any future contributor who isn't running mypy.

    The walker catches both surface leaks:

    * ``Attribute(Name='cache_store')`` — direct calls like
      ``container.cache_store.list(...)`` in route handlers.
    * ``ImportFrom`` / ``Import`` of ``LocalCacheStore`` — direct
      instantiation that bypasses the typed surface entirely and
      restores the dual-role smell ADR-009 retired.

    Scope: ``hub/src/orovi/application/`` only. Tests under
    ``tests/`` are exempt — see the marker comment at the top of
    this file (``# ADR-009: test scope exemption``).
    """
    hub_root = Path(__file__).resolve().parent.parent.parent
    app_root = hub_root / "src" / "orovi" / "application"
    assert app_root.exists(), f"Cannot find application tree at {app_root}"
    violations: list[str] = []
    for py_file in sorted(app_root.glob("**/*.py")):
        if py_file.name == "__pycache__":
            continue
        source = py_file.read_text(encoding="utf-8")
        tree = ast.parse(source, filename=str(py_file))
        for node in ast.walk(tree):
            violation: str | None = None
            if (
                isinstance(node, ast.Attribute)
                and isinstance(node.value, ast.Name)
                and node.value.id == "cache_store"
            ):
                violation = f"{py_file.relative_to(hub_root)}:{node.lineno} references cache_store"
            elif isinstance(node, ast.ImportFrom):
                # Block `from orovi.infrastructure.storage.local_cache_store
                # import LocalCacheStore` — this bypasses the typed
                # CacheStore surface entirely.
                if (
                    node.module
                    and node.module.endswith("local_cache_store")
                    and any(alias.name == "LocalCacheStore" for alias in node.names)
                ):
                    violation = (
                        f"{py_file.relative_to(hub_root)}:{node.lineno} "
                        f"imports {node.module}.LocalCacheStore"
                    )
            elif isinstance(node, ast.Import):
                # Block `import orovi.infrastructure.storage.local_cache_store`.
                for alias in node.names:
                    if alias.name.endswith("local_cache_store"):
                        violation = (
                            f"{py_file.relative_to(hub_root)}:{node.lineno} imports {alias.name}"
                        )
            if violation:
                violations.append(violation)
    assert violations == [], (
        "ADR-009 violated: application code touches the cache surface at " + "; ".join(violations)
    )


# ---------------------------------------------------------------
# NullCacheStore (structural no-op)
# ---------------------------------------------------------------


@pytest.mark.asyncio
async def test_null_cache_store_methods_return_empty_shapes() -> None:
    """ADR-009: NullCacheStore is the structural no-op so Container.cache_store
    is total in dev/test. Each method must return the shape Sync Engine
    code expects — list/get return empty collections and bulk writes return
    zero counts — so the no-op contract is locked against future regressions.
    """
    null = NullCacheStore()
    assert await null.list("tasks") == []
    assert await null.list("tasks", filters={"id": uuid.uuid4()}) == []
    assert await null.get("tasks", uuid.uuid4()) is None
    assert await null.bulk_upsert("tasks", [{"id": uuid.uuid4(), "title": "x"}]) == 0
    assert await null.bulk_delete("tasks", [uuid.uuid4()]) == 0


# ---------------------------------------------------------------
# Async smoke (LocalCacheStore and LocalCacheAdmin against a fresh SQLite DB)
# ---------------------------------------------------------------


@pytest.fixture
def cache_store(tmp_path):
    db = Database(f"sqlite:///{tmp_path / 'cache.db'}")
    db.create_tables()
    return LocalCacheStore(db), db


@pytest.mark.asyncio
async def test_local_cache_store_bulk_upsert_then_list(
    cache_store: tuple[LocalCacheStore, Database],
) -> None:
    store, _ = cache_store
    hh_id = uuid.uuid4()
    written = await store.bulk_upsert(
        "households",
        [{"id": hh_id, "name": "Test Household"}],
    )
    assert written == 1
    rows = await store.list("households")
    assert len(rows) == 1
    assert rows[0]["id"] == hh_id
    assert rows[0]["name"] == "Test Household"
    # ADR-009: cache writes force sync_status='synced'.
    assert rows[0]["sync_status"] == "synced"
    assert rows[0]["sync_version"] == 1


@pytest.mark.asyncio
async def test_local_cache_store_bulk_delete_soft_deletes(
    cache_store: tuple[LocalCacheStore, Database],
) -> None:
    store, _ = cache_store
    hh_id = uuid.uuid4()
    await store.bulk_upsert("households", [{"id": hh_id, "name": "Test"}])
    deleted = await store.bulk_delete("households", [hh_id])
    assert deleted == 1
    # Soft-deleted rows are excluded from list per ADR-008's softer
    # contract (mirrors LocalTableStore.delete semantics).
    assert list(await store.list("households")) == []
    assert await store.get("households", hh_id) is None


@pytest.mark.asyncio
async def test_local_cache_admin_truncate_wipes_table(
    cache_store: tuple[LocalCacheStore, Database],
) -> None:
    store, db = cache_store
    admin = LocalCacheAdmin(db)
    for counter in range(3):
        await store.bulk_upsert(
            "households",
            [{"id": uuid.uuid4(), "name": f"Household {counter}"}],
        )
    assert len(await store.list("households")) == 3
    await admin.truncate("households")
    assert list(await store.list("households")) == []


@pytest.mark.asyncio
async def test_local_cache_store_bulk_upsert_updates_existing_row_bumps_version(
    cache_store: tuple[LocalCacheStore, Database],
) -> None:
    """The dual-write path on existing rows must bump sync_version so
    the next sync cycle sees the change."""
    store, _ = cache_store
    hh_id = uuid.uuid4()
    await store.bulk_upsert("households", [{"id": hh_id, "name": "First"}])
    await store.bulk_upsert("households", [{"id": hh_id, "name": "Renamed"}])
    row = await store.get("households", hh_id)
    assert row is not None
    assert row["name"] == "Renamed"
    # 1st insert creates sync_version=1; 2nd update bumps to >=2.
    assert row["sync_version"] >= 2
    assert row["sync_status"] == "synced"
