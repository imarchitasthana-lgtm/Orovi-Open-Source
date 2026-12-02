# Sync Architecture

Orovi is offline-first. The local SQLite database is always writable, even when the hub is disconnected from Supabase. Changes are recorded locally and replicated to Supabase through a sync outbox.

## Design Goals

- Work offline without blocking the user.
- Preserve ordering of operations per table.
- Resolve conflicts automatically where possible.
- Support row-level versioning (`sync_version`).
- Allow full cache rebuild from the primary store.

## Components

### Local Cache (SQLite)

- Mirrors the Supabase schema.
- Serves reads without network calls.
- Records pending changes in `sync_outbox`.

### Sync Outbox

`sync_outbox` rows contain:

| Column | Purpose |
|--------|---------|
| `id` | Outbox entry ID |
| `table_name` | Target table |
| `record_id` | Target row UUID |
| `operation` | `insert`, `update`, or `delete` |
| `payload` | JSON payload for the operation |
| `created_at` | When the change was queued |
| `retry_count` | Number of retry attempts |
| `last_error` | Last error message |
| `processed_at` | When the change was applied upstream |

### Sync Cursors

`sync_cursors` tracks the last known sync state per table:

| Column | Purpose |
|--------|---------|
| `table_name` | Unique table name |
| `last_synced_at` | Timestamp of last successful sync |
| `last_sync_version` | Highest synced `sync_version` |

### Sync Engine (Future)

The sync engine will:

1. Read pending `sync_outbox` rows ordered by `created_at`.
2. Apply each operation to Supabase via PostgREST.
3. Mark the row as processed.
4. Pull remote changes since the last cursor.
5. Update the local cache and cursors.

## Conflict Resolution

- Last-write-wins based on `updated_at`.
- If a conflict is detected, the row is marked `sync_status = 'conflict'` and surfaced to the user for resolution.
- In the future, per-field merge rules may be added.

## Cache Rebuild

When the local cache is stale or missing:

1. Query Supabase for each table sorted by `updated_at`.
2. Truncate the local table.
3. Insert fetched rows.
4. Reset `sync_cursors`.

## Local-First Writes

All application writes follow this flow:

1. Validate input.
2. Insert/update/delete in the local SQLite store.
3. Queue a corresponding `sync_outbox` entry.
4. Return success immediately.
5. Background sync replicates to Supabase.

## Boundary Contract (ADR-009)

The sync architecture draws a strict boundary between two storage
surfaces — `TableStore` and `CacheStore` — and the Sync Engine is
the only component allowed to write to the cache. The full rules
live in [`ADR-009`](Decisions.md#adr-009-strict-store-boundaries)
and the boundary is enforced three ways:

- **Static (mypy strict)** — the `CacheStore` Protocol declares
  only `list`, `get`, `bulk_upsert`, `bulk_delete`. Single-row
  `insert`/`update`/`delete` are not on the surface, so any code
  typed against `CacheStore` cannot accidentally perform them.
  `mypy --strict` rejects the call.
- **Structural (AST walker test)** — a unit test parses every
  module under `hub/src/orovi/application/` and asserts that
  none references `cache_store` or imports `LocalCacheStore`
  directly. The test fails CI if a future contributor routes an
  application-layer write through the cache.
- **Total container (NullCacheStore)** — `Container.cache_store`
  always returns a `CacheStore` (never `None`); in dev/test mode
  it returns a structural `NullCacheStore` no-op so Sync Engine
  code is total without `None`-checks at every call site.

Destructive administration (`truncate`) is held on a separate
`BulkCacheAdmin` Protocol returned only as
`Container.cache_admin`, which is `None` in dev/test. The
everyday `CacheStore` surface intentionally has no `truncate`
method, so a misconfigured handler or future feature cannot
accidentally wipe the local replica in production.
