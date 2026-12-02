# Security

This document describes how Orovi authenticates, what tokens it
verifies, and how errors are surfaced. Combined with [`docs/API.md`](API.md)
and [`docs/Architecture.md`](Architecture.md), clients can integrate
securely without reading the source.

## Threat model

Orovi is a single-operator personal life OS. The Linux hub runs in
the user's home, Ollama runs locally, and Supabase stores data in the cloud.

| Threat | Mitigation |
|---|---|
| Network attacker intercepts Supabase JWT in transit | TLS-only; JWT verified locally with a server-side secret. |
| Tablet/iPhone leaks Supabase JWT (lost device) | Short-lived Supabase JWT, exchanged for a long-lived hub device JWT after `/device-register`. The Supabase token never has to be stored on the device. |
| Hub is breached, attacker reads Supabase service-role key | Production deployment uses a dedicated service-role key with Row-Level Security policies on Supabase tables; the hub is the only server that holds it. |
| Tablet calls hub with a stolen or forged JWT | All JWTs are HS256 with a server-side secret stored in `Settings`. Invalid signatures return `401 invalid_token` immediately. |
| Client integration assumes error shape `{"detail": "..."}` | Orovi returns `{"error": {"code", "message", "details"}}` for every failure (see [API.md](API.md)). Clients written against the contract cannot accidentally parse errors as successes. |
| Production deployment forgets to set `HUB_JWT_SECRET` | `Settings.model_post_init` refuses to construct a production `Settings` instance with empty/short secrets or a missing hub secret (see [ADR-006](Decisions.md)). |
| Cloud AI inference path is enabled by accident | `AIProvider` Protocol (ADR-010) is per-call routed through a single seam (`Container.ai_provider`); the production impl is `OllamaProvider` against a local HTTP host and there is no cloud impl. `AI_DISABLED=true` substitutes `NullAIProvider` which `chat`/`stream_chat` raises on. |

## Device-token staleness

Hub device JWTs embed `device_name`, `device_platform`, and
`household_id` claims at issuance. These claims are **stale** with
respect to the live primary store for up to the token's TTL
(default 30 days). If a device is renamed, the platform is changed,
or the user moves between households, the embedded claims continue to
report the old values until the device calls `/auth/device-register`
again and receives a freshly-issued token.

Clients that need up-to-date device metadata should:

1. Re-call `/auth/device-register` after any rename / re-platform
   operation.
2. Or treat the device principal's `device_name` and
   `device_platform` as a hint, not as authoritative — server-side
   reads from the `devices` row are the source of truth.

The staleness is a deliberate trade-off: it removes a per-request DB
read on the hot auth path. ADR-006 documents the rationale.

## Authentication model

Two distinct token types are accepted by the hub:

1. **Supabase Auth JWT** (signed by Supabase).
   * Algorithm: `HS256`.
   * Audience: `authenticated` (configurable via `SUPABASE_JWT_AUDIENCE`).
   * Verified by `SupabaseTokenVerifier` (`infrastructure/security/tokens.py`).
   * Carries Supabase user identity (`sub`, `email`, `role`).

2. **Hub device JWT** (signed by the hub).
   * Algorithm: `HS256`.
   * Audience: `hub-device`.
   * Verified by `HubTokenManager` (`infrastructure/security/tokens.py`).
   * Secret: `HUB_JWT_SECRET`. If unset, falls back to
     `SUPABASE_JWT_SECRET` (only acceptable in dev / local testing).
   * Carries device identity (`sub` = profile_id, `device_id`,
     `device_name`, `device_platform`, optional `household_id`).
   * TTL: 30 days by default; configurable per call.

### Resolution order

`decode_any_token` tries the Supabase verifier first, then the hub
manager. A single token cannot impersonate both kinds. The result is a
`Principal` (`application/security/principal.py`) with `kind:
"user" | "device"` and the appropriate identity fields populated.

`get_current_principal` (`presentation/api/dependencies.py`) is the
default identity dependency; `get_current_user` enforces Supabase-only
identity and is reserved for endpoints that require user-level
authentication.

## AI surface

The `/api/v1/ai/*` routes use the same `get_current_principal`
dependency as the rest of the app — there is no separate AI token.
Authorization today is row-level: `AIService` enforces that the
authenticated principal's `profile_id` matches every conversation /
memory / summary row the caller touches. Cross-profile reads return
404 with envelope code `conversation_not_found` / `memory_not_found`
(deliberately conflating existence and authorization, per ADR-007).

- The provider surface (`Container.ai_provider`) is the single seam
  for AI inference; nothing in the application layer reaches around it.
- `NullAIProvider` is the safe substitute when `AI_DISABLED=true`.
  `chat` raises `AIUnavailableError`; `stream_chat` emits a final NDJSON
  error chunk and closes — never a fake response.
- AI layer exceptions:
  * `AIUnavailableError` → `503 ai_unavailable` envelope (or
    NDJSON error chunk on the streaming path).
  * `AITimeoutError` → `503 ai_timeout` envelope (or NDJSON error chunk).
  * `AIInvalidResponseError` / `AIConfigError` propagate as 500
    `internal_error`.

### Retention and archive-not-delete

Per the master prompt rule, the AI surface never silently deletes user
knowledge:

- `AIMemory.is_archived` (Phase 3, ADR-011) is a user-facing archive
  flag, distinct from the Sync Engine's `deleted_at`.
- `AISummary` rows inherit `SyncMixin` so they are never deleted —
  they are soft-deleted via `deleted_at` and the Sync Engine
  replicates the archive to Supabase.
- `prompt_tokens` / `completion_tokens` are recorded on `AIMessage`
  for precise token accounting; the legacy `token_count` column is
  preserved so past rows still surface the sum.

## Secrets

| Env var | Required | Purpose |
|---|---|---|
| `SUPABASE_JWT_SECRET` | Yes (in production) | Verify Supabase Auth JWTs. |
| `SUPABASE_JWT_AUDIENCE` | Optional | Defaults to `authenticated`. |
| `HUB_JWT_SECRET` | Recommended in production | Verify hub device JWTs. Falls back to `SUPABASE_JWT_SECRET` if unset. |
| `SUPABASE_URL` | Yes (in production) | PostgREST endpoint. |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes (in production) | Only the hub holds this; never the clients. |
| `SUPABASE_ANON_KEY` | Optional | Used for client-side reads from PostgREST directly. |
| `OLLAMA_BASE_URL` | Yes (when AI is enabled) | Defaults to `http://localhost:11434`. The hub is the only host allowed to talk to the local Ollama; clients never see this URL. |
| `AI_DISABLED` | Optional | When `true`, the container swaps `ai_provider` for `NullAIProvider`; chat/stream raise so the API surface stays loud instead of silently failing. |
| `AI_HEALTH_CACHE_TTL_SECONDS` | Optional | TTL for `Container.ai_health_cache`. Defaults to 30 s. |

`HUB_JWT_SECRET` is intentionally independent of `SUPABASE_JWT_SECRET`
so the hub can rotate its verifier independently. Today they fall back
to the same secret to keep dev friction low; production deployments
MUST set `HUB_JWT_SECRET` explicitly.

## Authorization

Authorization today is row-level: services enforce that the
authenticated principal's `profile_id` matches the row's owner /
creator / assignee for tasks, conversations, memories, and summaries
they touch. This is the minimum required for the close-out; role-based
policies (user / admin) will land alongside the Focus +
Family Portal features.

## Stable error codes

Every failure response follows the contract in [API.md](API.md):

```json
{"error": {"code": "invalid_token", "message": "...", "details": null}}
```

Stable error codes emitted today:

| Code | HTTP | When |
|---|---|---|
| `missing_token` | 401 | No `Authorization` header. |
| `invalid_token` | 401 | Header not `Bearer ...`, JWT unparseable, signature mismatch, expired, or audience mismatch. |
| `user_token_required` | 403 | Endpoint requires a Supabase user JWT, but a hub device JWT was presented. |
| `task_not_found` | 404 | Task ID does not exist, was soft-deleted, or the caller is not the owner / creator / assignee. |
| `conversation_not_found` | 404 | AI conversation ID does not exist or does not belong to the caller. |
| `memory_not_found` | 404 | AI memory ID does not exist. |
| `validation_error` | 422 | Request body / query failed Pydantic validation. |
| `ai_unavailable` | 503 | AI provider raised `AIUnavailableError`. |
| `ai_timeout` | 503 | AI provider raised `AITimeoutError`. |
| `http_error` | any | Generic `HTTPException` with a string detail. |
| `internal_error` | 500 | Unexpected exception; logged with `path` and full stack. |

Clients should branch on `error.code`, never on `error.message`.

## Production lock-down checklist

* Set `HUB_JWT_SECRET` to a 32-byte random value, distinct from
  `SUPABASE_JWT_SECRET`.
* Set `OROVI_ENV=production` to engage any production-only
  guards in `Settings.is_production`.
* Set `OLLAMA_BASE_URL` to the local-only URL (the hub is the only
  host allowed to call Ollama).
* Run `alembic upgrade head` against the production `DATABASE_URL`
  BEFORE starting the service.
* Restrict `SUPABASE_SERVICE_ROLE_KEY` to the hub container; never
  ship it to clients.
* Run the hub behind a reverse proxy that terminates TLS; bind
  uvicorn to `127.0.0.1` and let the proxy handle the public surface.
