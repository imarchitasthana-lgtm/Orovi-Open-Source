# Architecture

**Project:** Orovi
**Version:** 1.0.0
**Last Updated:** 2026-07-28

## Overview

Orovi is a hub-and-spoke system with an offline-first mindset. The Linux hub is the authoritative local brain: it calls a configured cloud AI provider, hosts the FastAPI backend, schedules work, and manages focus. Supabase provides the primary persistent data store, authentication, and realtime sync across devices. SQLite on the hub functions as a local cache, temporary working database, and offline queue.

```text
┌─────────────────────────────────────────────────────────────────────┐
│                         Linux Hub (Kubuntu)                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐         │
│  │  FastAPI     │  │  Scheduler   │  │  Activity Monitor │         │
│  │  REST + WS   │  │  & Jobs      │  │  & Focus Engine   │         │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────────┘         │
│         │                  │                 │                      │
│  ┌──────▼───────┐  ┌───────▼───────┐  ┌──────▼───────┐            │
│  │  Services    │  │  AI Engine    │  │  Sync Engine  │            │
│  │  (App Layer) │  │  ─ AIService  │  │  (queue)      │            │
│  │              │  │  ─ ContextBld │  │               │            │
│  │              │  │  ─ Memory Svc │  │               │            │
│  │              │  │  ─ Summary Sv │  │               │            │
│  │              │  │  ─ Convo Svc  │  │               │            │
│  └──────┬───────┘  └───────┬───────┘  └──────┬───────┘            │
│         │                  │                 │                     │
│  ┌──────▼──────────────────▼─────────────────▼──────────┐         │
│  │  Repositories                                          │         │
│  │   ‣ TableStore (primary, single-row CRUD)             │         │
│  │   ‣ CacheStore  (cache,   bulk-only writes)           │         │
│  └────────────────────────────────┬──────────────────────┘         │
│         │                          │                                │
│  ┌──────▼───────┐          ┌───────▼────────┐                      │
│  │  SQLite      │          │  Supabase      │                      │
│  │  local cache │          │  primary store │                      │
│  │  / queue     │          │  / remote sync │                      │
│  └──────────────┘          └────────────────┘                      │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────┐
│  Supabase (Auth, PostgreSQL, Realtime, Storage)                     │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────┐
│  Responsive Web App, Tablet, iPhone                            │
└─────────────────────────────────────────────────────────────────────┘
```

## Core Principles

| Principle | Application |
|-----------|-------------|
| **Clean Architecture** | Domain logic is independent of frameworks; infrastructure lives in adapters. |
| **SOLID** | Single-responsibility services; interface-based repositories. |
| **Dependency Injection** | FastAPI `Depends`, lightweight `Container` with lazy singletons. |
| **Repository Pattern** | All data access goes through the `TableStore` interface. |
| **Offline-First** | SQLite writes first; sync queue pushes to Supabase. |
| **Event-Driven** | Domain events trigger scheduling, notifications, and sync. |
| **Archive-not-Delete** | User knowledge is archived (`is_archived`), never silently dropped. |

## Layer Architecture (Hub)

### Presentation Layer
- FastAPI routers (`presentation/api/v1/`):
  * `tasks.py`, `auth.py`, `health.py` — Phase 1 close-out.
  * `ai.py` — Phase 3 AI surface (ADR-010 / ADR-011 / ADR-012).
- WebSocket handlers (future)
- CLI commands (future)

### Application Layer
- DTOs (`application/dto/`):
  * `task_dto.py` — Phase 1 task shapes.
  * `ai_dto.py` — Phase 3 chat, memory, summary, health, model DTOs.
- Services (`application/services/`, `application/ai/`):
  * `auth_service.py`, `task_service.py` — Phase 1.
  * `ai_service.py` — orchestrator (assistant turns, history, memory recall).
  * `aisettings_service.py` — per-profile model + temperature + max_tokens.
  * `conversation_service.py` — `AIConversation` + `AIMessage` lifecycle.
  * `context_builder.py` — proportional token budget enforcement.
  * `memory_service.py` — top-K recall with recency-weighted scoring.
  * `summary_service.py` — daily/weekly/monthly rollups with cache-first.
- Use cases orchestrated by FastAPI dependencies.
- Application-layer security primitives (`application/security/`):
  `Principal` dataclass + `decode_any_token` resolver.

### Domain Layer
- Entities and value objects (future — see ADR deferred list)
- Domain events (future)
- Domain services (future)

### Infrastructure Layer
- Database engine, migrations (`alembic/`), and SQLAlchemy models.
- Storage adapters drive two typed surfaces (ADR-009):
  * `TableStore` ABC + `LocalTableStore` / `SupabaseTableStore`
    implementations back `Container.primary_store` (single-row
    CRUD on the authoritative store).
  * `CacheStore` `typing.Protocol` + `LocalCacheStore`
    implementation back `Container.cache_store` (bulk-only mirror
    for the Sync Engine). Application code can read it; writes
    belong to the Sync Engine (Phase 2 Slices 2-5).
- AI infrastructure (`infrastructure/ai/`):
  * `ai_provider.py` — `AIProvider` Protocol (ADR-010).
  * `ollama_provider.py` — production implementation against
    the cloud provider's `/chat/completions` over `httpx`.
  * `fake_ai_provider.py` — in-memory test double.
  * `null_ai_provider.py` — structural no-op used when `AI_DISABLED=true`.
  * `health_cache.py` — TTL-bounded health snapshot.
  * `ai_types.py` — `ChatRequest` / `ChatResponse` / `ChatStreamChunk`
    / `AIHealthStatus` / `ModelInfo` + the `AIError` hierarchy.
- Security: JWT verification, token managers
- External clients: cloud AI provider, Supabase

## AI Engine — Phase 3

The AI Engine is the orchestrator that ties every other AI layer
together. `AIService.chat` / `stream_chat` is the single entry
point for chat turns; it:

1. Resolves the active model + temperature + max_tokens from the
   per-profile `AISettings` (with global defaults fallback).
2. Recalls top-K memories via `MemoryService.rank_top_k`,
   bumping `last_accessed_at` on every fetched row (ADR-011).
3. Pulls the recent conversation history
   (`HISTORY_FETCH_LIMIT` messages) via `ConversationService`.
4. Builds the `ChatRequest` via `ContextBuilder`, enforcing the
   server-side proportional budget (memory 800, history 3000,
   system + current_user + assistant tail; truncates oldest
   history on overflow).
5. Calls the provider over `AIProvider.chat` or
   `AIProvider.stream_chat` (ADR-012 NDJSON contract).
6. Persists the user message **before** the provider call (so a
   downstream failure leaves the conversation recoverable) and
   the assistant message **after** a successful terminal chunk.
7. Tracks `prompt_tokens` + `completion_tokens` on `AIMessage`
   per ADR-011.

The streaming path is crash-safe: if the provider raises
mid-stream without emitting `done`, `AIService.stream_chat`
assembles a fallback `ChatResponse` from accumulated deltas and
persists whatever the caller already received before re-raising,
so the route layer can emit a final NDJSON error chunk.

## Memory Engine (ADR-011)

- `MemoryService.rank_top_k(profile_id, k)` returns the top-K
  rows scored by `importance × (1 / (days_since_last_accessed + 1))`.
  `last_accessed_at` falls back to `created_at` for brand-new
  memories so a row starts at full recency.
- Default `MemoryService.list_active()` filters
  `is_archived=False` so archived rows never leak into chat
  recall unless the caller explicitly opts in (route parameter
  `include_archived=true`).
- Archive is **one-way**: `is_archived` flips from `False` to
  `True` and the row stays queryable. There is no unarchive
  endpoint by design — the master prompt rule is
  "never delete user knowledge automatically".
- The `is_archived` boolean is independent of the Sync Engine's
  `deleted_at`. Default retrieval is `is_archived=False AND
  deleted_at IS NULL` so the two semantics never collide.

## Summaries (ADR-011)

`SummaryService` is the on-demand rollup layer:

- Storage: single `AISummary` table keyed on
  `(profile_id, period_type, period_start)` so cross-period
  rollups are homogeneous (weekly can be derived from seven
  daily rows via a single SQL `GROUP BY`).
- Generation: cache-first. A repeat request for the same
  period returns the cached row without a provider call.
- Provider call uses the resolved model (from
  `AISettings`/`ai_settings` row or the override passed to the
  route) and persists the chosen model alongside the content
  so follow-up requests stay cacheable even if the user later
  flips `active_model`.

## Principal Abstraction

Endpoints consume a `Principal` (a frozen dataclass in
`application/security/principal.py`) via a FastAPI dependency. The
Principal is the *authenticated caller* with one of two kinds:

* `kind == "user"` — Supabase Auth JWT. Fields include `email`, `role`,
  `display_name`.
* `kind == "device"` — hub device JWT (returned by `/auth/device-register`).
  Fields include `device_id`, `device_name`, `device_platform`.

Two FastAPI dependencies are available:

* `get_current_principal` — accepts either token kind. Default for
  most endpoints, including every `/api/v1/ai/*` route.
* `get_current_user` — Supabase-only. Use for endpoints that require
  user-level identity.

See ADR-006 and [`docs/Security.md`](Security.md).

## Container

`Container` is the hub's single dependency-injection seam. Every
attribute is a lazy singleton so background jobs share the same
instance.

- Storage surfaces: `primary_store` (always total, ADR-009),
  `cache_store` (always total, returns `NullCacheStore` in dev),
  `cache_admin` (`None` in dev, present against supabase).
- AI surfaces (ADR-010): `ai_provider` (cloud / Null depending on
  `AI_DISABLED`), `ai_health_cache` (TTL snapshot),
  `ai_service`, `conversation_service`, `memory_service`,
  `summary_service`, `ai_settings_service`, `context_builder`.

## Schema Migrations

Schema is owned by Alembic. `hub/alembic.ini` + `hub/alembic/env.py`
configure a `Base.metadata`-driven autogenerate pipeline with
SQLite-friendly batch mode. The Phase 0 initial migration produces
every Phase 0 table; **Phase 3 adds** `b5d3a7c12eff` (down_revision
`de159bc1f854`) which adds `aisummary`, the `is_archived` boolean
on `ai_memory`, and `prompt_tokens` / `completion_tokens` on
`ai_messages`. Production deployments run `alembic upgrade head`
against `DATABASE_URL` BEFORE starting the service.

## Components

### Linux Hub
- **FastAPI REST Server:** Entry point for all clients and internal services.
- **AI Engine:** `AIService` + `ContextBuilder` + `MemoryService` +
  `SummaryService` + `ConversationService` + per-profile
  `AISettings`. Cloud AI is the only runtime provider.
- **Scheduler:** Background jobs for daily planning, reminders, and sync.
- **Activity Monitor:** Tracks active applications and idle time.
- **Focus Engine:** Enforces focus blocks and screen-time policies.
- **Sync Engine:** Replays the local outbox to Supabase and pulls remote changes.

### Supabase
- **Auth:** Supabase Auth issues JWTs for users and devices.
- **PostgreSQL:** Primary persistent store for all application data.
- **Realtime:** Pushes changes to connected clients.
- **Storage:** Files, attachments, and exports.

### Clients
- **Tablet Dashboard (Flutter):** Primary dashboard.
- **iPhone (SwiftUI):** Portable companion with Screen Time integration.
- **Responsive web app (Next.js):** Personal workspace for desktop and mobile browsers.

## Data Flow

1. Client authenticates with Supabase and sends the JWT to the hub.
2. Hub verifies the JWT locally and provisions the profile in the primary store.
3. Writes go to the primary store (Supabase in production, SQLite in local/dev mode) and are queued in the sync outbox.
4. Reads prefer the local cache; misses hit Supabase.
5. AI chat turns call the cloud provider from the hub; messages, memories, and
   summaries are persisted into the primary store through the same
   services the rest of the app uses.
6. Background sync replays the outbox and refreshes the cache.

## Journal Engine (Phase 5)

The Journal is the user's daily-entry surface — one markdown row
per day per profile — backed by SQLite FTS5 for fast content
search and an autosave contract driven by a monotonic
`revision_id` per row.

### Autosave contract

- **PUT-only, full content.** No incremental PATCH. The frontend
  sends the entire `content` plus the `revision_id` it last
  observed; the server replaces the row's content and bumps
  `revision_id` by exactly 1.
- **Optimistic concurrency.** A `revision_id` less than the row's
  current value raises `StaleRevisionError` → HTTP 409 with
  `current_revision_id` in the failure envelope's `details` so
  the client can re-fetch and retry. A `revision_id` more than
  `current + 1` is also rejected: a client claiming state the
  server doesn't have on record is suspicious.
- **First-ever save** sends `revision_id: null`; the server seeds
  `revision_id = 1`.
- **Owner enforcement.** The autosave route cross-checks
  `entry.profile_id` against the principal profile_id on every
  PUT; mismatches return HTTP 404 (we never leak existence of
  another user's row).

### FTS5 search index

- One mirror virtual table (`journal_entries_fts`) per base
  table; it stores `(entry_id UNINDEXED, date UNINDEXED, content)`
  with `tokenize='porter unicode61'`.
- Three triggers keep the mirror in sync: `AFTER INSERT`,
  `AFTER UPDATE` (delete-then-insert so a content rewrite
  invalidates old hits), `AFTER DELETE`.
- Search query selects from the FTS mirror and joins back to
  the base table so the same row-level filters
  (`deleted_at IS NULL`, `profile_id = :pid`) apply identically
  to the autosave read path.
- SQLAlchemy 2.0 stores `Uuid` columns on SQLite as a
  32-character hex string (no hyphens); the FTS query binds
  `:pid` and `:entry_id` in that hex form to avoid
  type-mismatched JOIN keys.
- `journal_entries_fts` is a **materialized mirror**, not an
  external-content table (because the base PK is UUID and FTS5's
  external-content mode wants an INTEGER rowid column). Cost is
  paid as an INSERT/UPDATE/DELETE per row mutation; the indexes
  stay current at the database layer, not the application layer.

### Extraction pipeline

- The autosave route fires the extraction as a fire-and-forget
  `asyncio.create_task` *after* writing the response, so the
  user's save latency is unaffected.
- The task reads the entry back, builds a cheap extraction
  prompt, calls `AIProvider.chat` with a tight `max_tokens`
  budget, parses the response as JSON (tolerant of code fences
  and surrounding prose), validates each tuple, and persists
  surviving tuples via the standard `MemoryService.store`
  contract.
- Failure modes — provider unavailable, JSON parse error,
  per-tuple invalid, per-tuple store failure — are individually
  caught and recorded; the worst outcome is
  `extraction_status='failed'` in the database, never a 500
  leaking into the autosave response.
- The task is pinned in `_pipeline._inflight` so it cannot be
  garbage-collected mid-extraction; on completion a
  `add_done_callback` removes it from the set.

### ContextBuilder integration

- On every chat turn the `AIService` does an `asyncio.gather`
  over `MemoryService.rank_top_k(...)` and
  `JournalService.search_for_context(profile_id, query=..., k=5)`.
- A `JournalService` outage (FTS5 error, missing subsystem,
  exception) is caught and degraded to an empty journal block;
  the chat request never fails because the journal source is
  unavailable.
- The budget split in `ContextBuilder` is `system` 500,
  `memory` 800, `journal` 600, `history` 1400, `current_user`
  200, and the remainder goes to the assistant. The journal
  block is trimmed from the tail if the encoded block exceeds
  the budget — quietly, mirroring the memory-budget behavior
  (best-effort context enrichment, never load-bearing).

### Supabase portability

- The autosave / calendar / list-recent paths are
  dialect-agnostic because they go through `primary_store`.
- The FTS5 raw-sql path is the only piece that needs to swap
  to `tsvector` + GIN when Supabase becomes primary; the
  `JournalService.search` / `search_for_context` methods,
  callers, and DTOs stay identical.

## AI Policy

AI reasoning uses the configured cloud provider. Messages and permitted context are sent to that provider. See [AI.md](AI.md).
