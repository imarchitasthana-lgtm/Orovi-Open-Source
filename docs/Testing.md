# Testing

Orovi tests live under `hub/tests/` and are split into two layers.
Every new feature must include both: a unit test against the smallest
reasonable surface, plus an integration test that exercises the FastAPI
app end-to-end. CI enforces both.

## Layers

### Unit (`hub/tests/unit/`)

Tests a single module in isolation. No FastAPI app, no HTTP client.

* `test_principal.py` — `decode_any_token` resolves Supabase and hub JWTs;
  rejects invalid tokens; `Principal.to_public_dict()` shape per kind.
* `test_tokens.py` — `HubTokenManager` round-trips with metadata; wrong
  secret, wrong audience, and wrong-fallback-secret paths.
* `test_responses.py` — `ok` / `fail` envelope helpers and status codes.
* `test_local_table_store.py` — SQLite insert/get/list/update/delete,
  soft delete via `SyncMixin`, UUID coercion, sync_status/version
  bumps after update.
* `test_storage_split.py` — ADR-009 contract: AST-walks the
  application tree for `cache_store` references; verifies
  `Container.cache_store` / `cache_admin` wiring per `PRIMARY_STORAGE`
  mode.
* `test_ai_phase3.py` — Phase 3 AI layer unit suite. Covers
  `OllamaProvider` retry-on-`AIUnavailableError`-only, `FakeAIProvider`
  canned streaming output, `NullAIProvider` chat/stream error shapes,
  `AIService.chat` + `stream_chat` crash-safety (user message
  persisted before first chunk, partial assistant response assembled
  and persisted on mid-stream failure, exception re-raised), `AIService`
  user-persistence ordering (user-before-provider-call and
  user-before-first-yield invariants), `ContextBuilder` proportional
  budget enforcement (memory 800, history 3000, system + user +
  assistant tail; oldest-history truncation on overflow), recency-
  weighted memory ranking (`importance × 1 / (days + 1)` with
  `last_accessed_at` falling back to `created_at`), `MemoryService`
  ISO-string timestamp coercion, and `SummaryService` cache hit /
  miss flow against the `aisummary` table.

### Integration (`hub/tests/integration/`)

Spin up a `TestClient(create_app(settings))` and exercise routes
through the real FastAPI dependency stack.

* `test_health.py` — `/health` returns the standard envelope.
* `test_tasks.py` — task CRUD with Supabase tokens.
* `test_whoami.py` — `/auth/me` accepts both Supabase and hub tokens;
  `/device-register` issues a hub token; full device-login flow; envelope
  error codes on auth failure.
* `test_alembic.py` — `alembic upgrade head` against a fresh DB produces
  every Phase 0 + Phase 3 table; `alembic downgrade base` removes
  them cleanly. The revision graph is `de159bc1f854 → b5d3a7c12eff`.
* `test_ai_routes.py` — Phase 3 end-to-end suite. Overrides
  `Container._ai_provider` with a `FakeAIProvider` so every
  `/api/v1/ai/*` route can run without a live Ollama host. Covers:
  - Authentication baseline (routes share `get_current_principal`).
  - `GET /ai/models` returns the provider inventory through the
    standard envelope.
  - `GET /ai/health` TTL-cached status (true/false via `FakeAIProvider`
  vs `NullAIProvider` injection).
  - `GET /ai/conversations` empty on a brand-new principal.
  - `GET /ai/conversations/{id}` not-found envelope
    (`conversation_not_found` 404).
  - `POST /ai/chat` non-streaming: standard envelope, model + message +
    token accounting, provider called once.
  - `POST /ai/chat` empty `user_message`: 422 `validation_error`.
  - `POST /ai/chat` provider-unavailable: 503 `ai_unavailable` envelope.
  - `POST /ai/chat` streaming: `application/x-ndjson` content-type,
    incremental `delta` frames then terminal `done=true response=...`.
  - `POST /ai/memory` create / list / archive (active + with-archived).
  - `POST /ai/memory` importance-out-of-bounds: 422 `validation_error`.
  - `POST /ai/memory/{id}/archive` not-found: 404 `memory_not_found`.
  - `POST /ai/summaries/generate` cache hit on a repeat request
    (provider invocation count unchanged between the two calls).
  - `GET /ai/summaries?period_type=bogus`: 422 `validation_error`.

## Fixtures

`hub/tests/conftest.py` exposes:

* `settings` — `Settings` bound to a `tmp_path`-resident SQLite DB,
  `PRIMARY_STORAGE=local`, fanned-in test secrets for both Supabase
  and hub JWTs.
* `client` — a `TestClient` over a freshly built `create_app(settings)`.
* `auth_headers` — Supabase-style Authorization header (uses a fresh
  per-test user UUID, run through `get_or_create_profile`).

The AI integration test reuses `client` and `auth_headers` directly
and injects a `FakeAIProvider` against `Container._ai_provider`
BEFORE any singleton is constructed, so `ai_service` +
`ai_health_cache` lazily-built on the route request see the test
double.

Whoami tests build their own Supabase and hub JWTs explicitly so each
scenario is self-explanatory.

## How to run

```bash
cd hub
.venv/bin/pytest                 # full suite (88 tests, Phases 1+2+3)
.venv/bin/pytest tests/unit      # unit only
.venv/bin/pytest tests/integration/test_ai_routes.py
.venv/bin/pytest tests/integration/test_alembic.py
.venv/bin/pytest tests/integration/test_whoami.py::test_full_device_login_flow
.venv/bin/pytest -vv             # verbose
```

## What is NOT covered yet

* The Supabase PostgREST adapter (`SupabaseTableStore`) is not exercised
  end-to-end; a fake PostgREST server belongs with the sync engine
  (Phase 2 Slices 2-5).
* `LocalTableStore` against PostgreSQL — dev/test runner is SQLite by design.
* Live Ollama (`OllamaProvider` against a real `OLLAMA_BASE_URL`) — the
  unit suite asserts the retry-on-`AIUnavailableError`-only invariant;
  a full httpx-recorded integration test belongs with Phase 4 hardening.

## Conventions

* Test files start with `test_` and live next to the layer they cover.
* Async tests use `@pytest.mark.asyncio` (or omit the marker —
  `asyncio_mode=auto`); both are supported by `pyproject.toml`.
* Assertion failures should include enough context to fix the bug
  without re-running the test under a debugger.
* No mocking of internal Orovi modules. If you need a fake, it
  must be a real adapter example (e.g. `FakeAIProvider`,
  `NullAIProvider`, or a fake PostgREST handler).
* Integration tests pin assertions to the **envelope** shape
  (`{"data": ...}` / `{"error": {"code", ...}}`); never to the
  inner DTO fields alone, so envelope drift surfaces immediately.
