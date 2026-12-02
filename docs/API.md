# API

The Linux hub exposes a FastAPI-based REST API. WebSocket support will be added in a later phase.

## Base URL

```
http://localhost:8000
```

## Response and Error Envelope

Every Orovi response is **one of two shapes**:

```json
// Success
{"data": <object>}

// Failure
{"error": {"code": <string>, "message": <string>, "details": <object|null>}}
```

Clients should treat these as the only valid shapes. The
`{"detail": "..."}` FastAPI default is **never** emitted by Orovi
endpoints; it is rewritten to the failure envelope by exception
handlers registered in `presentation/api.responses.install_exception_handlers`.
See ADR-007.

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

## Authentication

There are two valid token kinds:

| Kind | Audience header | Issued by | Use |
|---|---|---|---|
| Supabase Auth JWT | `aud: "authenticated"` | Supabase Auth | Tablet/iPhone login, web/admin, admin dashboard. |
| Hub device JWT | `aud: "hub-device"` | `/api/v1/auth/device-register` | Long-lived token exchanged from the Supabase JWT. Sufficient for `/auth/me`, `/ai/*`, and (Phase 2+ read endpoints). |

Both tokens are verified locally with HS256. The hub never forwards
authentication requests to Supabase.

The header format is:

```http
Authorization: Bearer <token>
```

## Endpoints

### Health

```http
GET /health
```

Returns the hub status, database connection state, and sync status.

### Auth

#### Get current principal (`/auth/me`)

```http
GET /api/v1/auth/me
Authorization: Bearer <supabase_or_hub_token>
```

Returns the authenticated principal in the standard envelope. The
response's `kind` field tells the client whether a Supabase user JWT
or a hub device JWT was resolved.

#### Register a device (exchange Supabase JWT for hub device token)

```http
POST /api/v1/auth/device-register
Authorization: Bearer <supabase_jwt>
Content-Type: application/json

{
  "name": "My Tablet",
  "platform": "tablet",
  "device_token": "optional-fcm-token"
}
```

Returns a hub-issued device token (30-day TTL) carrying device
metadata.

### Tasks

`/api/v1/tasks/` CRUD endpoints — see the Phase 1 close-out.

### AI (ADR-010 / ADR-011 / ADR-012)

All `/api/v1/ai/*` routes accept either token kind via
`get_current_principal`. The standard envelope still wraps every
non-streaming response; the streaming chat route emits NDJSON.

#### Chat

```http
POST /api/v1/ai/chat
Authorization: Bearer <supabase_or_hub_token>
Content-Type: application/json

{
  "user_message": "What's on my morning plan today?",
  "conversation_id": "optional-uuid",
  "stream": true
}
```

- `stream=true` (default) → `200 application/x-ndjson`. Each line is a
  `ChatStreamChunk`:

  ```json
  // incremental
  {"done": false, "delta": "Hello"}
  // final
  {"done": true, "response": {<ChatResponse>}}
  // error (mid-stream)
  {"done": true, "error": "ai_unavailable"}
  ```

- `stream=false` → `200 {"data": <ChatResponseOut>}`. Provider failure
  → `503 {"error": {"code": "ai_unavailable", ...}}`.

#### Conversations

| Method | Path | Behavior |
|---|---|---|
| GET | `/api/v1/ai/conversations` | List the caller's conversations, newest first. |
| GET | `/api/v1/ai/conversations/{id}` | Conversation plus message list. `404 conversation_not_found` if the id does not exist or the caller does not own it. |

#### Memory

| Method | Path | Behavior |
|---|---|---|
| GET | `/api/v1/ai/memory` | List active (`is_archived=false`) memories. Pass `?include_archived=true` to include archived rows. |
| POST | `/api/v1/ai/memory` | Create a memory row. Body: `{category, key, value, importance}`. Importance is 1–10 (422 otherwise). |
| POST | `/api/v1/ai/memory/{id}/archive` | Flip `is_archived=true`. `404 memory_not_found` if the row does not exist. |

Archive-not-delete (ADR-011): once `is_archived` is true, the row is
excluded from default recall but stays queryable through
`include_archived=true`. There is no `unarchive` endpoint today —
the master prompt rule is "archive, don't recycle" so the action
is one-way and the row remains auditable.

#### Summaries

| Method | Path | Behavior |
|---|---|---|
| GET | `/api/v1/ai/summaries` | List cached summaries; `?period_type=daily|weekly|monthly` filters. |
| POST | `/api/v1/ai/summaries/generate` | On-demand generation. Cache-first: a repeat request for the same `(profile_id, period_type, period_start)` returns the cached row without a provider call. |

#### Health + Models

| Method | Path | Behavior |
|---|---|---|
| GET | `/api/v1/ai/health` | TTL-cached provider health (default 30 s). |
| GET | `/api/v1/ai/models` | List locally available models (name, size_bytes, family). |

## Failure Format

Non-200 responses follow the failure envelope. Examples:

```json
{
  "error": {
    "code": "invalid_token",
    "message": "Token is neither a valid Supabase nor a valid hub JWT",
    "details": null
  }
}

{
  "error": {
    "code": "validation_error",
    "message": "Request payload failed validation",
    "details": [
      {"loc": ["body", "title"], "msg": "field required", "type": "value_error.missing"}
    ]
  }
}
```

## Streaming Notes

The streaming endpoint does **not** wrap the standard envelope.
Clients must parse the body line-by-line (one JSON object per line)
and branch on `done` first, then on `response is not None` vs
`error is not None`. The terminal chunk always carries
`done: true`.

Clients benefiting from server-sent heartbeats should rely on
HTTP/2 keep-alive against the upstream proxy.

### Journal (Phase 5)

All journal routes are under `/api/v1/journal` and require either
a Supabase user JWT or a hub device token (same `get_current_principal`
contract as the rest of the API). Responses use the standard envelope.

| Method | Path                                | Purpose                                                   |
| ------ | ----------------------------------- | --------------------------------------------------------- |
| GET    | `/api/v1/journal/today`             | Return (or auto-create) the caller's entry for today.     |
| PUT    | `/api/v1/journal/{entry_id}`        | Autosave full content + `revision_id` for the entry.     |
| GET    | `/api/v1/journal/search?q=...`      | FTS5 BM25-ranked search across the caller's entries.     |
| GET    | `/api/v1/journal/calendar?...`      | Calendar grid for the given `year`/`month`.               |
| GET    | `/api/v1/journal/recent?limit=...`  | Most recent entries for the navigation strip.             |

```http
GET /api/v1/journal/today
→ {
    "data": {
      "id": "uuid",
      "profile_id": "uuid",
      "entry_date": "2026-07-28",
      "content": "",
      "content_format": "markdown",
      "revision_id": 1,
      "tags": null,
      "entry_metadata": null,
      "extraction_status": "pending",
      "extraction_run_at": null,
      "created_at": "2026-07-28T15:39:12Z",
      "updated_at": "2026-07-28T15:39:12Z"
    }
  }
```

```http
PUT /api/v1/journal/{entry_id}
Body (JournalSaveIn):
  {
    "content": "Started running again this morning.",
    "revision_id": 2,            // required; null = first save
    "content_format": "markdown", // optional; defaults to "markdown"
    "tags": ["habit"],            // optional; sticky
    "entry_metadata": { "mood": "ok" }  // optional; sticky
  }
→ {
    "data": {
      "entry": { ...JournalEntryOut... }
    }
  }
```

Stale `revision_id` → HTTP **409 Conflict**:

```json
{
  "error": {
    "code": "journal_revision_conflict",
    "message": "Journal revision is stale; reload the entry and retry.",
    "details": { "current_revision_id": 5 }
  }
}
```

`revision_id` that points to a different owner's entry → HTTP **404 Not Found**:

```json
{
  "error": {
    "code": "journal_entry_not_found",
    "message": "The journal entry does not exist or does not belong to the caller."
  }
}
```

```http
GET /api/v1/journal/search?q=running&limit=20&tag=habit
→ {
    "data": {
      "query": "running",
      "hits": [
        {
          "entry_id": "uuid",
          "date": "2026-07-28",
          "snippet": "Started <<running>> again...",
          "score": -3.45,
          "tags": ["habit"],
          "entry_metadata": null
        }
      ]
    }
  }
```

`snippet` is BM25-ranked (lower `score` = more relevant) and uses
`<<...>>` delimeters around matching tokens.

```http
GET /api/v1/journal/calendar?year=2026&month=7
→ {
    "data": {
      "year": 2026,
      "month": 7,
      "days": [
        { "date": "2026-07-12", "entry_id": "uuid" },
        { "date": "2026-07-15", "entry_id": "uuid" },
        { "date": "2026-07-28", "entry_id": "uuid" }
      ]
    }
  }
```

```http
GET /api/v1/journal/recent?limit=30
→ {
    "data": [
      { ...JournalEntryOut... },
      ...
    ]
  }
```

#### Autosave contract — full PUT only

The autosave path is **full content + revision_id** (no incremental
PATCH). Every successful PUT bumps `revision_id` by exactly 1.
A `revision_id` smaller than the row's current value yields
HTTP 409 with `current_revision_id` in `details` so the client
can re-fetch the canonical revision and retry. The first-ever
save sends `revision_id: null`; the server seeds `revision_id = 1`.

The PUT response is fire-and-forget for the AI extraction pass.
`extraction_status` flips server-side from `pending` →
`completed` / `failed` / `skipped`. The PUT response is always 200
when the autosave itself succeeded; extraction failures are
audited, never surfaced to the write path.

## Future Endpoints

- Calendar events
- Daily plans
- Reading sessions
- Focus sessions
- Screen-time policies
- Sync status and trigger
