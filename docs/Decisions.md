# Architecture Decision Records

## ADR-001: Local AI with Ollama

**Problem:** Orovi needs AI capabilities without relying on cloud providers for reasoning.

**Alternatives considered:**
1. Cloud AI APIs (OpenAI, Anthropic) — fast but violates the privacy-first, local-only requirement.
2. Self-hosted cloud GPU — complex and costly.
3. Ollama on the Linux hub — simple, private, configurable.

**Decision:** Use Ollama running on the Linux hub for all inference.

**Reasoning:**
- Keeps prompts and data on the local machine.
- Supports swapping models without architecture changes.
- Aligns with the project's privacy and control goals.

**Tradeoffs:**
- Requires a capable Linux machine.
- Initial setup and model downloads are user responsibilities.

## ADR-002: Supabase as Primary Persistent Store

**Problem:** Orovi needs reliable, cross-device persistent storage.

**Alternatives considered:**
1. SQLite as primary — simple but cannot sync across devices.
2. Self-hosted PostgreSQL — adds operational burden.
3. Supabase — managed PostgreSQL with auth, realtime, and RLS.

**Decision:** Use Supabase PostgreSQL as the primary persistent store.

**Reasoning:**
- Built-in authentication and authorization.
- Row Level Security for fine-grained access control.
- Realtime updates across clients.
- Managed backups and scaling.

**Tradeoffs:**
- Requires internet connectivity for sync.
- Local cache and sync outbox are needed for offline use.

## ADR-003: SQLite as Local Cache and Offline Queue

**Problem:** The hub needs fast local reads and offline resilience.

**Alternatives considered:**
1. In-memory store — loses data on restart.
2. Redis — adds another service.
3. SQLite — zero-config, SQL compatible with PostgreSQL.

**Decision:** Use SQLite as the local cache, temporary working database, and offline queue.

**Reasoning:**
- Minimal operational overhead.
- SQLAlchemy models can target both SQLite and PostgreSQL.
- Sync outbox can be implemented as a SQLite table.

**Tradeoffs:**
- SQLite has limited concurrency compared to PostgreSQL.
- Enums and UUIDs require emulation on SQLite.

## ADR-004: Repository Pattern with TableStore Interface

**Problem:** Business logic should not depend on a specific database technology.

**Alternatives considered:**
1. Direct SQLAlchemy usage in services — couples logic to ORM.
2. Active Record — mixes data access and domain logic.
3. Repository pattern with abstract interface — clean separation.

**Decision:** Implement a `TableStore` interface with SQLite and Supabase adapters.

**Reasoning:**
- Services depend on an interface, not an implementation.
- Easy to swap primary storage for tests or future backends.
- Aligns with Clean Architecture and SOLID principles.

**Tradeoffs:**
- More boilerplate than direct ORM usage.
- Generic interface may need extension for complex queries.

## ADR-005: Supabase JWT Verified Locally

**Problem:** The hub needs to authenticate users and devices securely.

**Alternatives considered:**
1. Forward every request to Supabase Auth for verification — adds latency and failure modes.
2. Verify Supabase JWT locally using the project secret — fast and stateless.
3. Maintain user sessions in the hub — adds state and complexity.

**Decision:** Verify Supabase JWTs locally and issue hub-specific device tokens.

**Reasoning:**
- Supabase Auth issues standard HS256 JWTs that can be verified locally.
- Hub device tokens allow tablets/phones to authenticate without sharing Supabase tokens.
- Stateless verification scales well.

**Tradeoffs:**
- JWT secret must be kept secure on the hub.
- Token revocation relies on expiration or a blocklist (future work).

## ADR-006: Unified Principal Abstraction for Auth

**Problem:** Multiple token types (Supabase JWT, hub device JWT) need to be
resolved to a single identity that any route can consume via a FastAPI
`Depends` argument, without each handler re-implementing token parsing.

**Alternatives considered:**
1. **Per-route token parsing** — every handler decodes the header itself.
   Rejected: every new route must re-validate, easy to leak Supabase-only
   or hub-only parsing bugs.
2. **Tightly coupled `decode_supabase_token` + `decode_hub_token`
   dependencies** — two distinct dependencies, one per token kind.
   Rejected: clients (and routes) must pick the right dependency, and
   we cannot express "either is fine" cleanly.
3. **`Principal` dataclass with a single `decode_any_token` resolver** —
   one identity, one dependency, one conversion path.
   Selected.

**Decision:**
- A frozen `Principal` dataclass in `application/security/principal.py`
  carries `kind ∈ {"user", "device"}` plus the appropriate identity
  fields. User-only fields (`email`, `role`, `display_name`) and
  device-only fields (`device_id`, `device_name`, `device_platform`)
  are exclusive per `kind`.
- `decode_any_token(token, *, settings)` tries the Supabase verifier
  first, then the hub device verifier; either succeeds or `TokenError`
  is raised.
- `HubTokenManager.create(...)` carries device metadata
  (`device_name`, `device_platform`, optional `household_id`) in the
  JWT payload so the Principal decoder can populate those fields
  without an extra DB round-trip on the hot path.
- Two FastAPI dependencies are exposed:
  * `get_current_principal` — accepts either token kind.
  * `get_current_user` — Supabase-only, legacy-compatible.

**Reasoning:**
- One canonical identity model across the API; new endpoints pick the
  dependency whose restrictiveness matches their needs.
- Auth-failure errors flow through the standard envelope (ADR-007) so
  responses are uniform regardless of which verifier fails.
- Embedding device metadata in the JWT removes a per-request DB
  read while still letting the principal carry it.

**Tradeoffs:**
- The JWT carries more data than a bare device ID; this is acceptable
  for a 30-day-TTL device token.
- If `kind` is too coarse over time (e.g. admin, user),
  extend to `Literal["user", "device", ...]` without breaking
  existing call sites.

## ADR-007: Standard API Response and Error Envelope

**Problem:** Orovi clients (tablet, iPhone, future extended clients
desktop) must integrate against a stable JSON contract. Today success
responses use `{"data": ...}` (per API.md) but errors leak FastAPI's
default `{"detail": ...}` shape, forcing every client to special-case
Orovi auth errors.

**Alternatives considered:**
1. **Document the inconsistency** and live with it.
   Rejected: each client eventually writes brittle parsing logic and the
   problem compounds.
2. **Drop `{"data": ...}` and use FlatBuffers / protobuf.**
   Rejected: increases client complexity, adds tooling, and is not
   justified for a 32-table app.
3. **Unify every response into one envelope shape; install exception
   handlers on the FastAPI app.**
   Selected.

**Decision:**
- All success responses: `{"data": <object>}` via the `ok()` helper in
  `presentation/api/responses.py`.
- All failure responses: `{"error": {"code": <string>, "message": <string>,
  "details": <object|null>}}` shaped via the `fail()` helper and
  consistent across `HTTPException`, `RequestValidationError`, and
  unhandled exceptions.
- Error codes are stable strings (e.g. `missing_token`,
  `invalid_token`, `validation_error`, `internal_error`).
- Clients branch on `error.code`, never on `error.message`.

**Reasoning:**
- One contract, two shapes, exhaustive coverage via FastAPI exception
  handlers. Clients can write a single parser.
- Stable codes mean error UX can be designed against identifiers rather
  than message text.
- The envelope is implemented as a small helper module rather than a
  global monkey-patch, so it is easy to test (`tests/unit/test_responses.py`).

**Tradeoffs:**
- Slightly larger JSON payloads (always `data` or `error` key) — not a
  concern for human-facing tablet traffic.
- Future schema changes must keep both envelope keys stable across
  clients. ADRs for any breaking change to the contract are mandatory.

### Domain 404 deliberately conflates with authorization 403

Row-level resources (e.g. `TaskService._owned_task`) return `None`
when the row **does not exist OR the caller is not the owner / creator /
assignee**. Both routes emit `error.code: "task_not_found"` on a 404
instead of a `403 forbidden` or a separate `task_unauthorized`. This
deliberately avoids leaking row existence to a caller who is not
authorised for it. The rule is: **once the request is authenticated,
row-level access decisions live behind the 404 envelope**. Any future
endpoint that splits these into separate codes must document the split
in an ADR.

## ADR-008: Acknowledge SQLite Dual-Role Tech Debt

**Problem:** Per the master prompt, SQLite is *only* the local cache,
offline queue, and temporary working data — never the source of truth.
Today `LocalTableStore` plays two roles at once:

* Primary store when `PRIMARY_STORAGE=local` (dev / tests).
* Local cache when `PRIMARY_STORAGE=supabase` (production once the
  sync engine lands).

The two roles diverge over time:
* Primary writes run on the validation code path (services, DTOs).
* Cache writes must run behind a sync-engine copier so the schema
  mirrors Supabase and never drifts.

Mixing them in one class today is acceptable for Phase 1, but a Phase 2
debt we explicitly own.

**Decision:** Land `LocalTableStore` as-is in Phase 1. Phase 2 (sync
engine) will introduce a dedicated `CacheStore` (or split the existing
class by mode) backed by the outbox processor. This ADR is the
acknowledgement, not the resolution.

**Reasoning:**
- Refactoring the storage layer before sync exists would either
  double the work or build around a shape we cannot validate yet.
- Recording the debt is the smallest durable thing we can do today.
- Tests already work against both modes (`PRIMARY_STORAGE=local` and
  the alembic upgrade against the same SQLite file), so the abstraction
  is real even if it is dual-purpose.

**Tradeoffs:**
- Until Phase 2, contributors may inadvertently use primary-store
  patterns in cache contexts (e.g. write directly from a route). The
  README and `docs/Sync.md` warn against this; reviewers must too.

## ADR-009: Strict Store Boundaries (CacheStore Protocol + BulkCacheAdmin)

**Problem:** ADR-008 acknowledged that ``LocalTableStore`` plays two
roles. The Sync Engine that lands in Phase 2 Slices 2-5 needs the
cache surface to be distinctly typed — application code MUST NOT
write into the cache row-by-row, and the cache writes MUST be
discoverable from a single import path so contributors cannot ship
a route handler that writes directly to the cache. Further, a
destructive ``truncate`` operation must not sit on the same surface
that application code is permitted to read.

**Alternatives considered:**
1. **Unified ``TableStore`` with a `mode` flag** (``mode=primary|cache``).
   Rejected: violates SRP; couples outbox-sync logic to application
   validation paths; impossible to enforce at compile time.
2. **Distinct base classes via inheritance** (``LocalCacheTableStore``
   extends ``LocalTableStore`` and overrides write methods).
   Rejected: brittle inheritance; couples caching strategy to the
   adapter backend; collapses the boundary if anyone swaps adapter
   implementations.
3. **Narrowed ``CacheStore`` ``typing.Protocol`` (bulk-only writes)
   plus a separate ``BulkCacheAdmin`` ``typing.Protocol`` for the
   destructive rebuild wipe.** Selected.

**Decision:**
- Application writes go exclusively via ``Container.primary_store``
  (the ``TableStore`` ABC: ``list`` / ``get`` / ``insert`` /
  ``update`` / ``delete``, single-row CRUD).
- Sync Engine writes go exclusively via ``Container.cache_store``
  (the ``CacheStore`` Protocol: ``list`` / ``get`` / ``bulk_upsert``
  / ``bulk_delete``, bulk-only writes).
- The destructive ``truncate`` operation lives on a separate
  ``BulkCacheAdmin`` Protocol returned only by
  ``Container.cache_admin`` so the everyday ``CacheStore`` surface
  stays free of a wipe.
- ``CacheStore`` does NOT expose single-row ``insert`` / ``update`` /
  ``delete`` and does NOT expose ``truncate``. Application code may
  READ from either surface; it must not WRITE to the cache.
- The boundary is enforced statically: ``CacheStore`` and
  ``BulkCacheAdmin`` are ``typing.Protocol`` so ``mypy strict``
  rejects any application code that calls a non-cache method on a
  ``CacheStore``-typed attribute.
- The runtime ADR-009 contract test
  (``tests/unit/test_storage_split.py``) AST-walks the application
  tree (``hub/src/orovi/application/``) for ``cache_store``
  references and direct ``LocalCacheStore`` imports, failing CI if
  any application-layer code touches the cache surface.
- ``Container.cache_store`` is always total: it returns a
  ``LocalCacheStore`` in production (``primary_storage ==
  "supabase"``) and a structural ``NullCacheStore`` no-op in dev /
  test (``primary_storage == "local"``). The empty-cache
  no-op keeps Sync Engine call sites free of ``None``-checks.
- ``Container.cache_admin`` is intentionally ``Optional``: a
  destructive wipe is not a dev/test exercise, so the property
  returns ``None`` in local mode and a ``LocalCacheAdmin`` in
  supabase mode. Sync Engine code branches before calling
  ``truncate`` — the asymmetry is deliberate and documented at
  the call site.

**Reasoning:**
- ``typing.Protocol`` gives structural subtyping, zero runtime
  overhead, and ``mypy strict`` enforcement with no dependency on
  inheritance or metaclasses.
- Bulk-only writes force the Sync Engine to commit cache changes
  per table batch — exactly what the outbox / cursor model expects.
- Putting ``truncate`` on a separate ``BulkCacheAdmin`` Protocol
  prevents the everyday cache surface from carrying a destructive
  wipe, so a misconfigured handler or future feature cannot
  accidentally wipe the local replica.
- The ``NullCacheStore`` no-op keeps Sync Engine call sites total
  across modes; the ``Optional`` ``cache_admin`` is the one
  deliberate asymmetry, documented inline.
- Single-row CRUD continues to live on the ``TableStore`` path
  used by application services, preserving the Phase 1 close-out
  surface unchanged.
- ADR-008's acknowledgment stays in place for historical accuracy,
  but new code MUST follow ADR-009.

**Tradeoffs:**
- Application code cannot directly upsert a single row from the
  cache side; the Sync Engine issues a one-element ``bulk_upsert``
  call. This is a 5-line cost on Slice 2 (Outbox Processor) for a
  lifetime of clean separation.
- Three storage-related surfaces are now in the codebase
  (``TableStore``, ``CacheStore``, ``BulkCacheAdmin``); developers
  learn which one to call for which operation.
- The structural-boundary walker test fails if any application
  module references ``cache_store``; treat it as adversarial-
  adjacent code and keep it green.

## ADR-010: AI Provider Protocol (Ollama-Only)

**Problem:** Phase 3 needs an AI layer that hides the local Ollama
call behind a typed boundary so the application layer (chat,
summaries, daily-plan prompts) is portable across providers. The
master prompt is explicit: **all AI reasoning runs locally via
Ollama**, so we are not designing for multi-provider fanout on day
one — but the contract must be small enough that a future remote
provider (Anthropic, Bedrock) can be dropped in without rewriting
the orchestrator. Today we have a real implementation (Ollama),
plus one test double (``FakeAIProvider``); tomorrow we may add a
second concrete impl.

**Alternatives considered:**
1. **Concrete ``OllamaClient`` class referenced everywhere.**
   Rejected: couples the application services to the HTTP shape
   (``httpx``, ``/api/chat``, ``prompt_eval_count``) so a provider
   swap means rewriting every call site.
2. **Inheritance-based ``BaseProvider``** (``OllamaProvider`` extends
   ``BaseProvider``). Rejected: fights ``mypy`` Protocol enforcement;
   requires runtime ``isinstance`` checks; couples retry policy to
   the inheritance tree rather than the call site.
3. **Narrowed ``AIProvider`` ``typing.Protocol``** with three
   methods: ``chat`` (non-streaming), ``stream_chat`` (async
   iterator of typed chunks), ``list_models`` plus a separate
   ``AIHealthCheck`` result. Selected.

**Decision:**
- ``AIProvider`` ``typing.Protocol`` in
  ``hub/src/orovi/infrastructure/ai/ai_provider.py`` declares
  exactly: ``chat() -> ChatResponse``, ``stream_chat() -> AsyncIterator[ChatStreamChunk]``,
  ``list_models() -> list[ModelInfo]``, ``health() -> AIHealthStatus``.
  Note: ``stream_chat`` is declared with a bare ``def`` (returning an
  ``AsyncIterator``), NOT ``async def``, because every concrete
  implementation is an async-generator function (``async def ... yield``).
  Declaring the Protocol's ``stream_chat`` as a sync ``def`` returning an
  ``AsyncIterator`` lets ``mypy --strict`` verify the contract
  structurally while the runtime async-iteration stays
  straightforward — reachable as ``async for chunk in
  provider.stream_chat(request):`` from the route layer.
- Concrete impl ``OllamaProvider`` (``ai/ollama_provider.py``)
  uses ``httpx.AsyncClient`` against ``OLLAMA_BASE_URL`` (defaults
  to ``http://localhost:11434``). Both ``chat`` and ``stream_chat``
  map to Ollama's ``POST /api/chat`` with the ``stream`` flag.
- ``FakeAIProvider`` (``ai/fake_ai_provider.py``) is the only other
  concrete impl today; it backs every unit/integration test.
- ``Container.ai_provider`` is the single seam: lazy-instantiated,
  singleton. Test code overrides the dependency via
  ``app.dependency_overrides`` so routes can be exercised without
  running Ollama.
- Token accounting lives on ``ChatResponse`` (and the final
  ``ChatStreamChunk``): ``prompt_eval_count``, ``eval_count``,
  ``total_duration_ns``. No double-bookkeeping in the application
  layer; the provider is the source of truth for what the model
  actually used.

**Reasoning:**
- ``typing.Protocol`` enforces the boundary statically the same way
  ADR-009 enforces the storage boundary — ``mypy strict`` rejects
  any code that calls a non-Protocol method on a
  ``AIProvider``-typed attribute.
- A protocol surface with four methods is the smallest shape that
  supports both chat and streaming; exposing only ``chat`` would
  force every client to buffer the response, breaking the tablet
  dashboard UX where the first token should land fast.
- Stream chunks carry the same shape as the non-streaming response
  so the application layer can persist ``AIMessage`` from a chunk
  iterator the same way it persists from a single ``ChatResponse``.

**Tradeoffs:**
- Hand-rolled retry (asyncio.sleep + exponential backoff) lives on
  the ``OllamaProvider`` because ``tenacity`` is not in our
  dependency tree. ``tenacity`` would have been the cleanest; we
  chose to avoid a new dependency rather than accept one of the
  experimental back-off libraries.
- The protocol does not declare retry as a parameter (the user can
  pass a custom ``retry_policy`` in the future) — it is owned by
  the implementation. Future: surface retry policy as part of the
  Protocol if middlewares (e.g. circuit breakers) are added.
- ``AIProvider.health()`` hits Ollama on every call by default; the
  ``Container.ai_health_cache`` wraps it with a 30-second TTL so
  the tablet dashboard can poll frequently without spamming the
  local inference server (separate small module, not on the
  protocol).

## ADR-011: Memory Engine Architecture

**Problem:** Phase 3 turns the hub into a searchable second brain.
Master prompt rule: **never delete user knowledge automatically —
archive instead**. We need a memory model that is durable across
restarts, queryable by the chat context builder, supports periodic
summaries (daily / weekly / monthly), and surfaces a clean
"archive" semantics that does not collapse with the existing
``SyncMixin.deleted_at`` soft-delete (which the Sync Engine owns).

**Alternatives considered:**
1. **Single ``notes`` blob in ``UserSetting`` JSON.** Rejected:
   SQLite/PostgreSQL JSON ops are awkward to query; no ranking;
   no per-row sync semantics; summary rows are indistinguishable
   from raw notes.
2. **Three separate summary tables** (``AIDailySummary``,
   ``AIWeeklySummary``, ``AIMonthlySummary``). Rejected: triple
   the migration cost; per-period code paths become homogeneous;
   cross-period rollups are harder.
3. **``AIMemory`` for facts + single ``AISummary`` table with a
   ``period_type`` enum (``daily|weekly|monthly``) for rollups.**
   Selected.

**Decision:**
- ``AIMemory`` (existing Phase 0 schema) gains a new column
  ``is_archived`` (``Boolean``, default ``False``, NOT NULL) per
  Phase 3 alembic migration. ``is_archived`` is **independent** of
  ``deleted_at``: ``deleted_at`` is the sync-engine structural
  soft-delete; ``is_archived`` is the user action of moving a
  memory out of the default retrieval set. Default retrieval
  filters ``is_archived = False AND deleted_at IS NULL`` so the
  two semantics never leak. Archive is one-way — we do not
  have an "unarchive" today because the master prompt asks for
  archive-not-delete and not a round-trip toggle; the row remains
  queryable via the dedicated archives view.
- ``AISummary`` (new table) carries ``id``, ``profile_id``,
  ``period_type`` (``daily|weekly|monthly``, ``CheckConstraint``),
  ``period_start`` (``Date``), ``period_end`` (``Date``),
  ``content`` (``Text``), ``ai_model`` (``Text``), ``source_message_count``
  (``Integer``). Inherits ``SyncMixin`` so summaries are never
  deleted — they get archived via ``deleted_at``. The
  ``AISummaryService`` writes the row when generation completes.
- Ranking without embeddings: ``score = importance * (1 / (days_since_last_accessed + 1))``
  computed at query time on the application layer; top-K
  selection by ``ORDER BY score DESC LIMIT ai_max_memory_in_context``.
  ``last_accessed_at`` is updated on every retrieval so a memory
  whose rank was used recently stays warm. No background decay
  cron job — the formula handles decay inline.
- Search: Phase 3 uses a simple SQL filter (case-insensitive
  substring on ``key`` and ``value::TEXT`` for ``MemoryCategory``
  rows). Embeddings-based semantic search is a deliberate
  follow-up; the layer is structured so the ranking
  function can be swapped in Slice 5 without touching callers.
- Daily / weekly / monthly summary generation is **on demand**
  via ``POST /ai/summary/generate`` (and a
  ``GET /ai/summary`` for an existing rollup if one is
  already cached in ``AISummary`` for that period). Scheduler
  integration is a follow-up; today the route is the trigger.

**Reasoning:**
- ``is_archived`` is the minimum surface needed to honor the
  archive-not-delete rule without colliding with sync-engine
  semantics. Once both columns are present, the application layer
  can never accidentally show archived rows by forgetting to
  filter — the default ``MemoryService.list_active`` carries
  the filter and is the only entry point.
- A single ``AISummary`` table with a ``period_type`` enum keeps
  the cross-period rollups homogeneous: weekly can be derived
  from seven daily rows, monthly from four or five weekly rows,
  via a single SQL ``GROUP BY period_date``. Three parallel
  tables would force three layers of aggregation code.
- Compute-on-demand is honest about the cost: a summary row
  is only created when a caller asks for it, which means
  ``AISummary`` reflects what the user has actually seen, not
  what the system has computed speculatively.
- The deterministic rank formula removes the need for a fragile
  background process. Recency decay is folded into the formula
  such that ``last_accessed_at`` updates are the only thing
  needed for a memory to "age out" of context.

**Tradeoffs:**
- Embeddings-backed semantic search is deferred to Slice 5. The
  formula-based rank is good enough for Phase 3's surface area
  (chat history + long-term memory of a single user) but will
  plateau when the memory row count crosses thousands.
- Daily summaries are usually computed the morning after; the
  morning-plan trigger (per ``AISettings.morning_plan_time``)
  is wired into the daily-summary route today, but it is the
  client that calls the route. A scheduler is the natural
  follow-up.
- The ``is_archived`` filter is enforced at the application
  layer; the database has no row-level security yet, so a raw
  ``TableStore.list("ai_memory")`` would still return archived
  rows. The boundary lives in the service, not in storage; the
  tests cover it.

## ADR-012: Streaming Response Contract (NDJSON)

**Problem:** The tablet dashboard and iPhone companion expect
first-token latency on chat to be in the hundreds of milliseconds,
not the multi-second budget of Google's first response. Phase 3
needs a streaming contract between the AI Engine and the clients
that (a) returns incremental chunks as they are produced, (b) does
not require re-architecting the FastAPI app, (c) is parseable by
both curl-style consumers and Flutter/Swift clients, and (d) keeps
the standard envelope (``ADR-007``) intact for synchronous,
non-streaming routes elsewhere.

**Alternatives considered:**
1. **Server-Sent Events** (``text/event-stream``). Familiar, has
   a heartbeat (``event: ping``) for keeping connections open
   behind proxies. Rejected: requires SSE-specific framing in
   the client (``event:`` / ``data:``), which Flutter/Swift
   clients either ignore or mis-render in the past. Adds
   transport complexity for marginal benefit over NDJSON when
   the heartbeat story is solved with HTTP/2 keep-alive.
2. **Plain text chunks** (``text/plain`` with raw ``message.content``
   per chunk). Rejected: clients must accumulate and post-process
   to know token accounting; there is no typed metadata for the
   "done" chunk.
3. **``application/x-ndjson``** — newline-delimited JSON, where
   each line is a complete ``ChatStreamChunk`` JSON object. The
   final chunk carries ``done: True`` plus
   ``prompt_eval_count`` / ``eval_count`` / ``total_duration_ns``.
   Clients can parse line-by-line, discard non-final chunks, and
   assemble a final ``ChatResponse`` for persistence. Selected.

**Decision:**
- ``POST /api/v1/ai/chat`` (the chat route) returns
  ``StreamingResponse`` with ``media_type="application/x-ndjson"``.
- Each chunk is a ``ChatStreamChunk`` (Pydantic model) yielding
  either ``{"delta": "the model wrote this", "done": false}``
  per token group or ``{"done": true, "response": <ChatResponse>}``
  on the final chunk.
- The streaming route does **NOT** use the standard ``ok()`` envelope.
  Streaming responses cannot be wrapped because they have no
  single "data" object. Error conditions before the stream opens
  still emit the envelope (``fail("ai_unavailable")``,
  ``fail("ai_timeout")``); errors mid-stream are encoded as a
  final chunk with ``{"done": true, "error": "ai_failure"}`` and
  the connection closes. Clients branch on
  chunk ``done`` AND optional ``error`` field — never on chunk
  message text.
- The non-streaming AI endpoints (``/ai/health``,
  ``/ai/models``, ``/ai/memory``, ``/ai/summary``,
  ``/ai/conversations``) keep the standard envelope.

**Reasoning:**
- NDJSON is the smallest transport that still gives clients
  typed chunks; a line is a JSON object that decodes
  one-to-one into ``ChatStreamChunk``.
- Standard envelope cannot wrap a stream because there is no
  single response object; the contract must change shape for
  the streaming route. Documented explicitly in
  ``docs/API.md`` so clients do not try to parse
  the line-delimited stream through the envelope parser.
- Heartbeat is solved transport-level (HTTP/2 keep-alive) and
  contract-level (the client can time-out after N seconds
  without a chunk and re-issue the request).
- Final chunk carries the full ``ChatResponse`` so the client
  can persist ``AIMessage`` from the same data the streaming
  UI just rendered — no second round-trip.

**Tradeoffs:**
- Clients that benefit from SSE heartbeats (long-running chat
  sessions behind aggressive proxies) do not get the explicit
  ping. The pragmatic answer is: if a proxy strips keep-alive,
  the streaming endpoint should be the second one to optimize,
  not the first.
- Error mid-stream can only carry ``error`` as a string in the
  final chunk; it does not get the envelope's ``code`` /
  ``details`` triple. We accept this because the alternative
  is a dual-channel response (envelope at the top, stream at
  the bottom) which has no precedent in the rest of the API.
- The streaming route does not get retry-on-fail by design;
  mid-stream failure closes the connection. Clients detect
  ``done == true && error`` and may re-issue the full chat with
  a  ``continue_conversation_id`` query parameter so the OpenAI
  pattern of "resume from the last persisted user message"
  works without an in-memory session layer.

## ADR-013: Cloud AI tier — when and how (guardrails)

**Problem:** The market-research docs (06/07) argue that an
Ollama-only product caps reach at ~5–10% of potential users and call a
cloud-AI fallback the top launch blocker; AI.md and ADR-001 commit to
100% local reasoning. The product's privacy claim ("no cloud AI, no
training on your journal") is its only defensible moat. The two
positions conflict, so the project needs a rule for when (if ever) a
cloud tier may exist — decided in advance, not under launch pressure.

**Alternatives considered:**
1. **Never add cloud AI, permanently.** Rejected: defensible for a
   single operator, but forecloses the documented reach problem before
   real user data can settle it.
2. **Add a cloud tier now (default or opt-in).** Rejected: there are
   no users yet to justify it, and any cloud path before demand
   validation spends the marketing moat on a problem that has not been
   proven to exist.
3. **Keep local-only today; write the guardrails a future cloud tier
   must satisfy.** Selected.

**Decision:** Orovi remains 100% local (Ollama) until **all** of the
following hold:
1. **Demand evidence** — a public launch or a real user cohort has
   shown that local-only reach is the binding constraint (e.g. a
   validated funnel stalls on "cannot run Ollama"), not assumed.
2. **Opt-in, default off** — cloud inference is a per-profile
   setting, default off, with prominent disclosure at enable time.
3. **No training, ever** — no journal, task, or chat content is used
   to train or fine-tune any model, local or cloud; a cloud provider
   must be a stateless inference API with zero retention (or
   documented retention the user explicitly consents to).
4. **Local remains the identity** — the moment a cloud tier exists,
   the privacy policy, support FAQ ("nothing is used to train a
   model"), and marketing are rewritten; the local-first story stays
   the headline.
5. **The seam stays clean** — any cloud provider implements the
   existing ``AIProvider`` Protocol (ADR-010); application code never
   branches on provider type.

**Reasoning:** The ``AIProvider`` seam already makes a future cloud
provider a contained change. Deciding the guardrails now preserves the
product's only moat while leaving the reach question open for real
data. In the single-operator context the cost of "wait" is near zero
and the cost of an early cloud path (a broken privacy claim) is high.

**Tradeoffs:** A cloud tier will one day require a privacy-policy and
FAQ rewrite plus a support surface for "my data went where?"
questions. Until then the 100% local claim stays true and is Orovi's
best marketing asset.
