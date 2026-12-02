# 05 — Frontend → Backend Feedback

A living list of gaps, blockers, and clarifications the frontend found while consuming the hub. Each item has a screen, the current behaviour, a suggested backend change, an expected benefit, and a breaking / non-breaking marker. New entries append at the bottom.

## Phase 10.3 snapshot

### B-103 — AI memory listing and search endpoint (BLOCKER for Trust Center AI Memory)

- **Screen**: `/settings/trust` → AI Memory.
- **Current behaviour**: the hub has no endpoint to list or search AI memories. The frontend uses an in-memory mock.
- **Suggested change**: add `GET /api/v1/ai/memory` returning `{ memories: [{ id, title, description, source, created_at, last_used_at, importance, reason, tags, archived }] }` with optional `?q=` and `?source=` filters.
- **Expected benefit**: users can view, search, and filter every memory the AI has formed.
- **Breaking / non-breaking**: additive.

### B-104 — AI memory mutation endpoints (BLOCKER for memory edit/delete)

- **Screen**: `/settings/trust` → AI Memory.
- **Current behaviour**: no endpoints exist to update, delete, archive, or disable similar memories.
- **Suggested change**: add `PATCH /api/v1/ai/memory/{id}`, `DELETE /api/v1/ai/memory/{id}`, `POST /api/v1/ai/memory/{id}/archive`, and `POST /api/v1/ai/memory/{id}/disable-similar`.
- **Expected benefit**: users can edit, delete, archive, and bulk-disable memories from the Trust Center.
- **Breaking / non-breaking**: additive.

### B-105 — Privacy preferences endpoint (BLOCKER for memory controls)

- **Screen**: `/settings/trust` → Controls and Privacy Modes.
- **Current behaviour**: privacy toggles (AI memory, private sessions, incognito, etc.) are stored locally.
- **Suggested change**: add `GET/PUT /api/v1/users/me/preferences/privacy` returning `{ ai_memory_enabled, remember_conversations, remember_journal_entries, remember_reading_activity, remember_completed_tasks, remember_goals, private_conversations_default, incognito_sessions_enabled, temporary_chat_default, privacy_mode }`.
- **Expected benefit**: privacy settings are consistent across devices and respected by the AI.
- **Breaking / non-breaking**: additive.

### B-106 — Data dashboard endpoint (BLOCKER for data dashboard)

- **Screen**: `/settings/trust` → Data Dashboard.
- **Current behaviour**: the hub does not expose a summary of the user's data footprint. Counts are mocked.
- **Suggested change**: add `GET /api/v1/users/me/data-dashboard` returning `{ categories: [{ id, label, count, size_bytes, last_updated }], total_size_bytes, ai_memory_count, storage_supported }`.
- **Expected benefit**: users immediately understand what data exists and how much of it there is.
- **Breaking / non-breaking**: additive.

### B-107 — Data export endpoints (BLOCKER for export data)

- **Screen**: `/settings/trust` → Export.
- **Current behaviour**: no backend export endpoints exist. Export requests are mocked.
- **Suggested change**: add `POST /api/v1/exports` to request an export (`{ scope, format }`) and `GET /api/v1/exports` to list pending/ready exports, plus a signed download URL.
- **Expected benefit**: users can download a copy of their data in a portable format.
- **Breaking / non-breaking**: additive.

### B-108 — Bulk deletion and account deletion endpoints (BLOCKER for delete data)

- **Screen**: `/settings/trust` → Delete.
- **Current behaviour**: no backend endpoints exist for bulk deletion of memories, journal, conversations, tasks, projects, or account deletion.
- **Suggested change**: add `POST /api/v1/users/me/delete` with `{ scope: "memories" | "journal" | "conversations" | "tasks" | "projects" | "account", confirm: "DELETE" }` and a separate `DELETE /api/v1/users/me` for account deletion with the same confirmation.
- **Expected benefit**: users can permanently remove their data or account through the Trust Center.
- **Breaking / non-breaking**: additive.

### B-109 — AI transparency snapshot endpoint (BLOCKER for "What Orovi Knows")

- **Screen**: `/settings/trust` → What Orovi Knows.
- **Current behaviour**: the hub does not expose a snapshot of the data the AI uses for personalization. Items are mocked.
- **Suggested change**: add `GET /api/v1/ai/transparency` returning `{ items: [{ id, category, title, description, source, created_at, why_it_matters }] }` and `DELETE /api/v1/ai/transparency/{id}` to remove an item.
- **Expected benefit**: users can see and control the exact context the AI uses to personalize responses.
- **Breaking / non-breaking**: additive.

### B-110 — Permission status endpoint (BLOCKER for permissions center)

- **Screen**: `/settings/trust` → Permissions.
- **Current behaviour**: permission status is mocked and not connected to real browser permission APIs or backend state.
- **Suggested change**: add `GET /api/v1/users/me/permissions` returning `{ permissions: [{ id, type, status, requested_at, last_used_at, reason }] }` and `PUT /api/v1/users/me/permissions/{id}` to update status.
- **Expected benefit**: users can review and manage device permissions consistently across platforms.
- **Breaking / non-breaking**: additive.

### B-111 — AI response context disclosure endpoint (future)

- **Screen**: AI chat response footer / details panel.
- **Current behaviour**: the AI does not disclose which memories, journal entries, tasks, or reading items were used to generate a response.
- **Suggested change**: include a `context_used` array in the chat stream / response envelope, listing `{ id, category, title, snippet }` of each item that influenced the response. Allow the frontend to render a "Context Used" panel.
- **Expected benefit**: users understand why the AI said what it said and can verify the source.
- **Breaking / non-breaking**: additive.

### B-112 — Storage usage endpoint (future)

- **Screen**: `/settings/trust` → Data Dashboard.
- **Current behaviour**: the backend does not report per-category or total storage size.
- **Suggested change**: add `GET /api/v1/users/me/storage` returning `{ total_size_bytes, categories: [{ id, size_bytes }] }`.
- **Expected benefit**: users can see how much storage their data occupies.
- **Breaking / non-breaking**: additive.

### B-113 — Storage preferences endpoint (BLOCKER for Data Ownership Center)

- **Screen**: `/settings/data-ownership`.
- **Current behaviour**: the hub has no endpoint to read or update per-category storage location preferences. The frontend stores them locally in a mock.
- **Suggested change**: add `GET/PUT /api/v1/users/me/preferences/storage` returning `{ journal_location, tasks_location, goals_location, reading_location, ai_memory_location, conversations_location, preferences_location, attachments_location }` where each value is one of `local`, `cloud`, `local_and_cloud`, `not_stored`, `device_only`.
- **Expected benefit**: users can choose where each category of their data lives, and the choice is respected by sync and storage layers.
- **Breaking / non-breaking**: additive.

### B-114 — Data ownership summary endpoint (BLOCKER for Data Ownership Center)

- **Screen**: `/settings/data-ownership`.
- **Current behaviour**: the hub does not expose per-category storage metadata such as current location, supported locations, item count, or last synced time. The frontend mocks these values.
- **Suggested change**: add `GET /api/v1/users/me/data-ownership` returning `{ categories: [{ id, label, description, current_location, supported_locations, size_bytes, item_count, last_synced_at }] }`.
- **Expected benefit**: users can see exactly where each category of their data is stored and what options are available.
- **Breaking / non-breaking**: additive.

### B-115 — Per-category export endpoint (BLOCKER for category export)

- **Screen**: `/settings/data-ownership`.
- **Current behaviour**: export is scoped to broad buckets (`all`, `memories`, `journal`) and is mocked.
- **Suggested change**: extend `POST /api/v1/exports` to accept per-category scopes (`ai_memory`, `conversations`, `preferences`, `attachments`) and return a signed download URL for the requested category.
- **Expected benefit**: users can download a single category of data without exporting everything.
- **Breaking / non-breaking**: additive.

### B-116 — Per-category deletion endpoint (BLOCKER for category deletion)

- **Screen**: `/settings/data-ownership`.
- **Current behaviour**: there is no backend endpoint to delete an entire category of data (e.g., all AI memories, all conversations). Bulk deletion is mocked.
- **Suggested change**: add `POST /api/v1/users/me/delete` accepting `{ scope: "ai_memory" | "conversations" | "journal" | "tasks" | "goals" | "reading" | "attachments" | "preferences", confirm: "DELETE" }`.
- **Expected benefit**: users can remove entire categories of data from the Data Ownership Center.
- **Breaking / non-breaking**: additive.

### B-102 — Build-time security header configuration endpoint (future)

- **Screen**: All routes.
- **Current behaviour**: the frontend hard-codes CSP and security headers in
  `web/next.config.ts`.
- **Suggested change**: provide a small environment/configuration endpoint or
  build-time env contract so operators can tighten CSP in production without
  rebuilding the app.
- **Expected benefit**: easier security hardening for production deployments;
  support for per-environment CSP values.
- **Breaking / non-breaking**: additive.

## Phase 1.2 snapshot

### B-01 — CORS `allow_methods` is missing `PUT` (BLOCKER)

- **Screen**: any browser client that uses the journal autosave (`PUT /api/v1/journal/{entry_id}`).
- **Current behaviour**: `hub/src/orovi/presentation/api/middleware.py:122` hard-codes `allow_methods=["GET", "POST", "PATCH", "DELETE"]`. The browser blocks the request at CORS preflight.
- **Suggested change**: change the list to `["GET", "POST", "PUT", "PATCH", "DELETE"]` so the autosave PUT works for browser-origin callers.
- **Expected benefit**: the Next.js app and the future PWA can use the journal autosave without server-side rewrite workarounds.
- **Breaking / non-breaking**: non-breaking. PUT becomes newly-allowed; existing methods continue to work.

### B-02 — Tasks endpoint requires Supabase user JWT only

- **Screen**: anything tablet-shaped that runs with a hub device JWT.
- **Current behaviour**: `hub/src/orovi/presentation/api/v1/tasks.py` uses `get_current_user` which forces `aud == "authenticated"`. A pure device-token tablet cannot list or create tasks.
- **Suggested change**: switch the dependency to `get_current_principal`; downstream route layer is unchanged.
- **Expected benefit**: tablet sessions can use hub device tokens end-to-end; the apps no longer need a Supabase token to talk to the tasks route family.
- **Breaking / non-breaking**: non-breaking for Supabase clients (still accepted); feature-add for device clients.

### B-03 — DTO wire shapes leak storage internals

- **Screen**: the dashboard task card.
- **Current behaviour**: `tasks.py:_serialize_task` returns `TaskResponse.model_validate(task)` over a storage dict that includes `sync_version`, `sync_status`, `deleted_at`, `recurrence_rule`. Pydantic drops "extra" silently, but downstream features may rely on those keys.
- **Suggested change**: declare `model_config = ConfigDict(extra="ignore")` on every wire DTO; store-side keys stay in storage layer, never cross the contract.
- **Expected benefit**: the wire shape is stable across backend schema changes so the frontend can roll out a new release without feature tests breaking.
- **Breaking / non-breaking**: soft breaking if a client reads `sync_version`.

### B-04 — `AIChat` non-streaming path can fabricate `conversation_id`

- **Screen**: web chat (non-streaming).
- **Current behaviour**: `hub/src/orovi/presentation/api/v1/ai.py:204` constructs `uuid.UUID(int=0)` when there is no conversation.
- **Suggested change**: synchronously create the conversation; return the real id.
- **Expected benefit**: clients receive an honest id; a subsequent turn can re-use it without ambiguity.
- **Breaking / non-breaking**: soft breaking. The placeholder is not a valid input for follow-up puts.

### B-05 — Health endpoint is a placeholder

- **Screen**: any "is the system up" badge on the dashboard.
- **Current behaviour**: `health.py` returns `ollama.reachable: null`, `sync.pending_count: 0`. Dashboards cannot reliably render "live" state.
- **Suggested change**: wire it to `ai_health_cache` + `sync_cursor` and the `sync_outbox` count.
- **Expected benefit**: dashboards can show honest status; operators can see the warning states before users complain.
- **Breaking / non-breaking**: non-breaking.

### B-06 — N+1 read in `TaskService.list_tasks`

- **Screen**: tablet Tasks list.
- **Current behaviour**: `tasks.py:36-42` reads subtasks one batch per task.
- **Suggested change**: a single batch read in the storage layer (`subtasks WHERE task_id = ANY(...)`).
- **Expected benefit**: cold-start list latency drops from O(N) to O(1).
- **Breaking / non-breaking**: non-breaking.

### B-07 — No pagination cursor for list endpoints

- **Screen**: dashboard list surfaces.
- **Current behaviour**: every list endpoint takes a single `limit`.
- **Suggested change**: add `?cursor=…&limit=…` to `/tasks/`, `/ai/conversations`, `/ai/memory`, `/journal/recent`.
- **Expected benefit**: bounded payload size as the user's data grows; stable over backend schema evolutions.
- **Breaking / non-breaking**: non-breaking; default limit is the safety net.

### B-08 — `/auth/device-register` response too small

- **Screen**: tablet cold start.
- **Current behaviour**: returns `{ device_id, hub_token }` only.
- **Suggested change**: return `{ device_id, hub_token, profile_id, household_id, principal_kind }`.
- **Expected benefit**: one round-trip per cold start instead of two.
- **Breaking / non-breaking**: non-breaking; new keys only.

### B-09 — No `/auth/device-refresh`

- **Screen**: any long-lived device session past day 28.
- **Current behaviour**: today, day 30 cuts the user off unless they re-register.
- **Suggested change**: add `POST /api/v1/auth/device-refresh` taking the current hub token and returning a fresh token without round-tripping Supabase.
- **Expected benefit**: zero-friction long-lived sessions; aligns with the SRS's "session refresh automatic" requirement (`docs/phase-0/01-srs.md § 3.1, AUTH-05`).
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-60 — Dashboard preferences endpoint (BLOCKER for dashboard settings)

- **Screen**: `/settings/dashboard`.
- **Current behaviour**: the hub has no endpoint to store dashboard layout,
  default view, or widget visibility. The frontend keeps them locally.
- **Suggested change**: add `GET/PUT /api/v1/users/me/preferences/dashboard`
  returning `{ default_view, widgets }`.
- **Expected benefit**: dashboard state is consistent across devices and can
  be honored by Mission Control.
- **Breaking / non-breaking**: additive.

### B-61 — Journal preferences endpoint (BLOCKER for journal settings)

- **Screen**: `/settings/journal`.
- **Current behaviour**: the hub has no endpoint to store journal autosave
  interval, default template, or editor toggles.
- **Suggested change**: add `GET/PUT /api/v1/users/me/preferences/journal`
  returning `{ autosave_interval_seconds, default_template, show_extraction_status,
  default_focus_mode }`.
- **Expected benefit**: journal editor behaviour is consistent across devices.
- **Breaking / non-breaking**: additive.

### B-62 — Reading preferences endpoint (BLOCKER for reading settings)

- **Screen**: `/settings/reading`.
- **Current behaviour**: the hub has no endpoint to store reader font, font
  size, or sync preferences.
- **Suggested change**: add `GET/PUT /api/v1/users/me/preferences/reading`
  returning `{ reader_font, reader_font_size, offline_sync, progress_sync }`.
- **Expected benefit**: reading experience is consistent across devices.
- **Breaking / non-breaking**: additive.

### B-63 — Locale preferences endpoint (BLOCKER for profile locale)

- **Screen**: `/settings/profile`.
- **Current behaviour**: the hub has no endpoint to store language, timezone,
  or date format.
- **Suggested change**: add `GET/PUT /api/v1/users/me/preferences/locale`
  returning `{ language, timezone, date_format }`.
- **Expected benefit**: dates and copy are presented consistently across
  devices.
- **Breaking / non-breaking**: additive.

### B-64 — Connected services endpoints (BLOCKER for integrations)

- **Screen**: `/settings/connected-services`.
- **Current behaviour**: the hub has no OAuth or connected-account endpoints.
- **Suggested change**: add `GET /api/v1/users/me/connected-services` and
  OAuth initiation/deletion endpoints for each provider (Google, Microsoft,
  Apple, GitHub, Spotify, Calendar).
- **Expected benefit**: users can link external accounts to enrich context.
- **Breaking / non-breaking**: additive.

### B-65 — Device/session management endpoints (BLOCKER for security)

- **Screen**: `/settings/security`.
- **Current behaviour**: the hub does not expose active sessions or devices
  with enough detail to render a security UI.
- **Suggested change**: add `GET /api/v1/auth/devices` returning device metadata
  and `DELETE /api/v1/auth/devices/{id}` to revoke a device.
- **Expected benefit**: users can audit and revoke access from the security
  page.
- **Breaking / non-breaking**: additive.

### B-66 — Recent login audit endpoint (BLOCKER for security history)

- **Screen**: `/settings/security`.
- **Current behaviour**: the hub has no recent-login history for the user to
  review.
- **Suggested change**: add `GET /api/v1/auth/recent-logins` returning
  `{ timestamp, device_name, location, method }`.
- **Expected benefit**: users can detect suspicious sign-in activity.
- **Breaking / non-breaking**: additive.

### B-67 — Accent color preference endpoint (BLOCKER for accent color)

- **Screen**: `/settings/appearance`.
- **Current behaviour**: the frontend can select an accent color but has no
  endpoint to persist it.
- **Suggested change**: add `GET/PUT /api/v1/users/me/preferences/appearance`
    returning `{ accent_color }`.
- **Expected benefit**: accent color is consistent across devices.
- **Breaking / non-breaking**: additive.

### B-68 — Advanced preferences endpoint (BLOCKER for advanced settings)

- **Screen**: `/settings/advanced`.
- **Current behaviour**: the hub has no endpoint for power-user toggles such as
  diagnostic logging.
- **Suggested change**: add `GET/PUT /api/v1/users/me/preferences/advanced`
  returning `{ diagnostic_logging }`.
- **Expected benefit**: advanced toggles are consistent across devices.
- **Breaking / non-breaking**: additive.

## Phase 9.1 snapshot

### B-80 — Global search endpoint (BLOCKER for universal search)

- **Screen**: Global command palette (`⌘K` / `Ctrl+K`).
- **Current behaviour**: the frontend uses a local mock index and scoring.
- **Suggested change**: add `GET /api/v1/search?q={query}` returning
  `{ groups: [{ category, items: [{ id, title, subtitle, category, icon,
  status, preview, breadcrumbs, lastUpdated, href }] }] }`.
- **Expected benefit**: search respects permissions, ranks across domains, and
  returns live data from tasks, projects, goals, journal, reading, statistics,
  AI chats, and settings.
- **Breaking / non-breaking**: additive.

### B-81 — Search result schema metadata

- **Screen**: Global command palette result cards.
- **Current behaviour**: the frontend defines the result card schema itself.
- **Suggested change**: guarantee that each search hit contains at least
  `id`, `title`, `href`, and `category`; optionally `icon`, `status`,
  `preview`, `breadcrumbs`, and `lastUpdated`.
- **Expected benefit**: the command palette can render rich, consistent result
  cards without per-domain logic.
- **Breaking / non-breaking**: additive.

### B-82 — Server-side recent searches

- **Screen**: Global command palette "Recent" group.
- **Current behaviour**: recent selections are stored only in localStorage.
- **Suggested change**: add `GET /api/v1/search/recent` and
  `POST /api/v1/search/recent` to sync recent selections across devices.
- **Expected benefit**: a user's recent searches follow them across devices and
  survive browser data clears.
- **Breaking / non-breaking**: additive.

### B-83 — Search analytics instrumentation

- **Screen**: Global command palette.
- **Current behaviour**: no telemetry is collected on search behaviour.
- **Suggested change**: expose server-side metrics for query latency, empty
  result rate, and item click-through by category.
- **Expected benefit**: relevance and ranking can be tuned from real usage.
- **Breaking / non-breaking**: additive.

### B-84 — Search result priority metadata

- **Screen**: Global command palette result list and preview panel.
- **Current behaviour**: the frontend has no `priority` field to rank or
  badge items within a category.
- **Suggested change**: add an optional `priority` field to each search hit.
- **Expected benefit**: high-priority tasks, goals, or flagged items can be
  surfaced first in the result list and marked in the preview panel.
- **Breaking / non-breaking**: additive.

### B-85 — Server-side pinned items

- **Screen**: Global command palette "Pinned" group.
- **Current behaviour**: pinned items are mocked and managed in localStorage.
- **Suggested change**: add `GET /api/v1/users/me/search/pinned` and
  `PUT /api/v1/users/me/search/pinned` to sync pinned results across devices.
- **Expected benefit**: the user's pinned shortcuts are consistent across
  tablets, desktop browsers, and phones.
- **Breaking / non-breaking**: additive.

### B-86 — Frequently used pages endpoint

- **Screen**: Global command palette "Frequent" group.
- **Current behaviour**: the frontend shows a static mock of frequently used
  pages.
- **Suggested change**: add `GET /api/v1/users/me/search/frequent` driven by
  backend usage analytics.
- **Expected benefit**: the command palette surfaces genuinely useful pages
  based on the user's actual behaviour.
- **Breaking / non-breaking**: additive.

### B-87 — Favorites endpoint

- **Screen**: Global command palette "Favorites" group.
- **Current behaviour**: favorites are a placeholder in the UI.
- **Suggested change**: add `GET /api/v1/users/me/search/favorites` and
  `PUT /api/v1/users/me/search/favorites` to manage starred items across domains.
- **Expected benefit**: users can pin important entities (tasks, books,
  projects, journal entries) and see them instantly in search.
- **Breaking / non-breaking**: additive.

### B-88 — Search history endpoint

- **Screen**: Global command palette "History" group.
- **Current behaviour**: selected search hits are stored only in localStorage.
- **Suggested change**: add `GET /api/v1/users/me/search/history` with
  cursor-based pagination.
- **Expected benefit**: cross-device search history and a foundation for
  personalized ranking.
- **Breaking / non-breaking**: additive.

### B-89 — Recent commands analytics endpoint

- **Screen**: Global command palette "Recent commands" group.
- **Current behaviour**: executed quick actions are stored only in
  localStorage.
- **Suggested change**: persist command usage on the backend and expose
  `GET /api/v1/users/me/search/commands`.
- **Expected benefit**: frequent and recent commands follow the user across
  devices and can feed command recommendations.
- **Breaking / non-breaking**: additive.

### B-90 — Search preview endpoint

- **Screen**: Global command palette preview panel.
- **Current behaviour**: the frontend derives preview metadata from the hit.
- **Suggested change**: add `GET /api/v1/search/preview?id={id}&category={category}`
  returning structured preview fields per category.
- **Expected benefit**: rich, domain-specific previews (task status, book
  progress, goal deadline) without shipping domain logic in the frontend.
- **Breaking / non-breaking**: additive.

### B-91 — Streaming search endpoint

- **Screen**: Global command palette.
- **Current behaviour**: the frontend debounces and polls the mock endpoint.
- **Suggested change**: support a streaming or Server-Sent Events search
  endpoint that returns results as they are ranked.
- **Expected benefit**: perceptually instant search for large indexes.
- **Breaking / non-breaking**: additive.

### B-92 — Backend-owned result grouping and ranking

- **Screen**: Global command palette.
- **Current behaviour**: the frontend groups mock hits by category.
- **Suggested change**: the global search endpoint should own grouping and
  ranking; the frontend only renders the provided `groups`.
- **Expected benefit**: consistent ranking logic across clients and the ability
  to A/B test ranking without client updates.
- **Breaking / non-breaking**: additive.

### B-93 — Search icon metadata contract

- **Screen**: Global command palette result cards and preview panel.
- **Current behaviour**: the frontend maps icon names to Lucide components.
- **Suggested change**: return an `icon` field on each hit from a backend-owned
  enum or allow a generic fallback.
- **Expected benefit**: clients do not need to know every possible icon name.
- **Breaking / non-breaking**: additive.

### B-94 — Empty-result analytics

- **Screen**: Global command palette empty state.
- **Current behaviour**: empty queries are not reported to the backend.
- **Suggested change**: collect anonymous or per-user empty-result signals to
  improve ranking and synonyms.
- **Expected benefit**: better relevance for common queries that currently
  return nothing.
- **Breaking / non-breaking**: additive.

### B-95 — Search filters

- **Screen**: Future search-filter UI in the command palette.
- **Current behaviour**: the frontend has no filter controls.
- **Suggested change**: add query parameters for domain, status, and date range
  to `GET /api/v1/search`.
- **Expected benefit**: advanced users can narrow search to a single domain or
  time window.
- **Breaking / non-breaking**: additive.


### B-10 — No live sync channel

- **Screen**: dashboard Live pill; journal extraction status flips; focus-session updates across devices.
- **Current behaviour**: nothing; the dashboard must refresh.
- **Suggested change**: ship `/sync/since?cursor=…&tables=…` for polls, and an SSE channel for streaming updates.
- **Expected benefit**: dashboard feels alive; matches the SRS "live synchronization via WebSocket" promise (`DASH-05`) — SSE is the lowest cost WebSocket-shaped option.
- **Breaking / non-breaking**: non-breaking.

### B-11 — Dashboard tasks endpoint lacks dashboard-optimized filter/sort

- **Screen**: Mission Control Dashboard "Up Next" widget.
- **Current behaviour**: `GET /api/v1/tasks/` returns every task assigned to the caller. The dashboard then filters out completed tasks and sorts by deadline client-side.
- **Suggested change**: add query params such as `?status=open&sort=deadline&limit=10` to `/api/v1/tasks/`, or introduce a dedicated `GET /api/v1/dashboard/briefing` that returns only the data needed for Mission Control.
- **Expected benefit**: smaller payload, faster Time-to-First-Meaningful-Paint, avoids shipping subtasks the dashboard does not render.
- **Breaking / non-breaking**: non-breaking; new optional query params.

### B-12 — `/health` payload is underspecified for dashboard status

- **Screen**: Mission Control Dashboard "System status" widget.
- **Current behaviour**: `/health` returns a status string and optional database/sync fields. The frontend must treat the shape permissively.
- **Suggested change**: stabilize the `/health` response schema with fields like `status`, `version`, `environment`, `database`, `sync`, and `ai_reachable` so the dashboard can render a consistent status card.
- **Expected benefit**: the dashboard can show environment, version, and subsystem status without defensive parsing.
- **Breaking / non-breaking**: non-breaking; additive fields.

### B-13 — Journal entries lack a stable word count

- **Screen**: Mission Control Dashboard "Today's journal" metric.
- **Current behaviour**: the frontend splits `content` on whitespace to estimate word count. This is inaccurate for markdown, ignores formatting, and will diverge from any backend analytics.
- **Suggested change**: add `word_count` (or compute it) to `JournalEntryOut` and include it in `entry_metadata`.
- **Expected benefit**: consistent metrics across clients; no client-side text parsing.
- **Breaking / non-breaking**: non-breaking; additive field.

### B-14 — Tasks endpoint lacks a priority/deadline score

- **Screen**: Mission Control Dashboard "Up Next" widget.
- **Current behaviour**: the dashboard sorts tasks client-side by priority tier then deadline. This duplicates policy and will break under pagination.
- **Suggested change**: add a server-side default sort by a composite score (priority + deadline) or expose `?status=open&sort=priority,deadline`.
- **Expected benefit**: the dashboard receives already-ordered data; policy lives in one place.
- **Breaking / non-breaking**: non-breaking; additive query param.

## Phase 4.1 snapshot

### B-18 — Journal entries lack a stable `word_count` (BLOCKER for consistent metrics)

- **Screen**: Journal entry header and Mission Control "Today's journal" metric.
- **Current behaviour**: the frontend splits `content` on whitespace to estimate word count. This is inaccurate for markdown, ignores formatting, and will diverge from backend analytics.
- **Suggested change**: add `word_count` to `JournalEntryOut` (computed or cached) and return it on every journal read path.
- **Expected benefit**: consistent metrics across clients; no client-side text parsing.
- **Breaking / non-breaking**: non-breaking; additive field.

### B-19 — `GET /api/v1/journal/recent` lacks pagination/cursor support

- **Screen**: `/journal/recent` and the sidebar recent-entries list.
- **Current behaviour**: the endpoint takes a single `limit` and returns the N newest entries. As the user's journal grows, the payload grows without bound and the sidebar cannot load older entries.
- **Suggested change**: add `?cursor=…&limit=…` pagination, or split a dedicated lightweight `/journal/recent?limit=7` summary from a paginated history endpoint.
- **Expected benefit**: bounded payload; scalable infinite-scroll history.
- **Breaking / non-breaking**: non-breaking; default limit preserves current behaviour.

### B-20 — Calendar endpoint has no year/month validation

- **Screen**: `/journal` sidebar calendar.
- **Current behaviour**: `GET /api/v1/journal/calendar?year=…&month=…` returns an 200 empty grid for out-of-range values (e.g. `month=13`).
- **Suggested change**: validate `year`/`month` and return `400 validation_error` for invalid ranges.
- **Expected benefit**: clearer error contract; prevents silently broken calendars.
- **Breaking / non-breaking**: non-breaking; currently accepted invalid inputs would now error.

### B-21 — Search endpoint returns raw `<< >>` delimiters in snippets

- **Screen**: `/journal/search` hit list.
- **Current behaviour**: `GET /api/v1/journal/search?q=…` returns `snippet` strings containing `<<term>>` markers. The frontend must parse and highlight them.
- **Suggested change**: keep the raw string for compatibility, but add a structured array such as `snippet_tokens: [{ text, highlight: boolean }]` so non-HTML clients can render highlights without string parsing.
- **Expected benefit**: more portable contract; simpler client rendering; no fragile delimiter parsing.
- **Breaking / non-breaking**: non-breaking; additive field.

## Phase 4.2 snapshot

### B-22 — Editor attachment preparation (future-ready)

- **Screen**: Journal editor.
- **Current behaviour**: the backend stores plain markdown text. There is no
  endpoint to receive images, audio, or other attachments that may later be
  embedded in entries.
- **Suggested change**: design `POST /api/v1/journal/attachments` that accepts
  multipart/form-data, returns a stable URL, and a markdown syntax or metadata
  block to embed it.
- **Expected benefit**: the editor UI can add an attachment placeholder today and
  wire the real upload later without changing the storage contract.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-23 — Journal revision history endpoint (BLOCKER for history browser)

- **Screen**: `JournalHistory` sheet on `/journal/today` and `/journal/[id]`.
- **Current behaviour**: the hub exposes only the current `revision_id` on the
  entry. The frontend cannot show a timeline of past revisions.
- **Suggested change**: add `GET /api/v1/journal/{id}/revisions` returning an
  ordered list of `{ revision_id, content, created_at }` (or diffs) so the
  history browser can render a real timeline.
- **Expected benefit**: users can browse and restore previous versions of an entry.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-24 — Reliable previous/next entry navigation

- **Screen**: `JournalEntryNav` on `/journal/today` and `/journal/[id]`.
- **Current behaviour**: the frontend approximates previous/next by fetching a
  large recent-entries list and sorting it chronologically. This is unreliable
  once the journal grows beyond the requested limit or spans many months.
- **Suggested change**: add `GET /api/v1/journal/{id}/neighbors` returning
  `{ prev_id, next_id }` (or nulls at the boundaries).
- **Expected benefit**: accurate, O(1) entry navigation; no client-side guesswork.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-25 — AI insights and knowledge graph endpoint

- **Screen**: `JournalInsights` sheet.
- **Current behaviour**: the sheet is a placeholder. There is no endpoint to
  populate AI Summary, Related Entries, Backlinks, or Extracted Memories.
- **Suggested change**: add `GET /api/v1/journal/{id}/insights` returning
  `{ summary, related_entries, backlinks, memories }`, or split into focused
  endpoints per section.
- **Expected benefit**: the knowledge panel becomes data-driven without frontend
  changes to its shell.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-26 — Search tag facets endpoint

- **Screen**: `/journal/search` tag filters.
- **Current behaviour**: the frontend derives tag filters from the result hits,
  so empty queries or unfiltered searches cannot surface available tags up front.
- **Suggested change**: add `GET /api/v1/journal/tags` returning the caller's
  unique journal tags.
- **Expected benefit**: a searchable, pre-populated tag facet list even before
  the user types a query.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-43 — Statistics & Insights API is not defined (BLOCKER for Statistics workspace)

- **Screen**: `/statistics` workspace.
- **Current behaviour**: the hub has no `/api/v1/statistics/` endpoints. The
  frontend derives simple metrics (counts, streaks, completion rates) by
  calling `listTasks`, `listJournalRecent`, `listBooks`, and `listConversations`
  concurrently and aggregating results client-side.
- **Suggested change**: add `GET /api/v1/statistics/overview` returning the
  `StatisticsOverview` shape defined in `web/lib/api/statistics.ts`, including
  task, journal, reading, AI, and productivity aggregates. Accept a
  `?range=today|week|month|year|all` query parameter.
- **Expected benefit**: O(1) dashboard summaries; no client-side aggregation;
  consistent metrics across clients; enables richer analytics (trends,
  comparisons) without exposing raw data.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-44 — Journal entries should expose a stable `word_count`

- **Screen**: `/statistics` journal metrics, Mission Control "Today's journal".
- **Current behaviour**: the frontend splits `content` on whitespace to estimate
  word count. This is inaccurate for markdown and will diverge from backend
  analytics.
- **Suggested change**: add `word_count` (computed or cached) to `JournalEntryOut`
  and include it on every journal read path.
- **Expected benefit**: consistent word counts across clients; simpler, faster
  statistics aggregation.
- **Breaking / non-breaking**: non-breaking; additive field.

### B-45 — Task statistics endpoint for dashboard summaries

- **Screen**: `/statistics` task charts, Mission Control task metrics.
- **Current behaviour**: the frontend fetches the full task list and counts
  statuses/priorities client-side.
- **Suggested change**: add `GET /api/v1/tasks/stats` returning
  `{ total, completed, pending, in_progress, overdue, completion_rate, trend }`.
- **Expected benefit**: bounded payload; accurate server-side analytics;
  consistent with future `/statistics/overview`.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-47 — Statistics activity time-series endpoint for charts

- **Screen**: `/statistics` activity bar chart and future trend charts.
- **Current behaviour**: the frontend can only derive a single aggregate point
  from existing list endpoints. It cannot show historical activity (tasks
  completed per day, journal words per week, pages read per month) without
  fetching every underlying record for the full time window.
- **Suggested change**: add `GET /api/v1/statistics/activity` returning a
  time-series array such as
  `{ range: "month", granularity: "day", data: [{ date, tasks_completed, journal_words, pages_read, conversations }] }`.
- **Expected benefit**: charts become meaningful and performant; the frontend
  no longer needs to load unbounded history to render a trend.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-46 — Reading statistics endpoint for dashboard summaries

- **Screen**: `/statistics` reading charts, Mission Control future Reading widget.
- **Current behaviour**: the frontend loads the full book list and derives
  counts for finished, in-progress, and want-to-read books.
- **Suggested change**: add `GET /api/v1/reading/stats` returning
  `{ books_finished, books_in_progress, want_to_read, pages_read, recently_opened }`.
- **Expected benefit**: dashboard widgets can render O(1) summaries without
  loading the entire library; consistent with `/statistics/overview`.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-48 — Unified period comparison endpoint for historical comparisons

- **Screen**: `/statistics` comparison charts and `/statistics/[domain]` drill-down pages.
- **Current behaviour**: the frontend derives "current" and "previous" period
  values locally by applying simple heuristics. This is not a real historical
  comparison and cannot support arbitrary date ranges.
- **Suggested change**: add `GET /api/v1/statistics/compare` accepting
  `domain`, `current_range`, and `previous_range` (or `range` + `compare_to`)
  and returning `{ current, previous, change_percent, direction }`.
- **Expected benefit**: accurate, backend-owned period comparisons; the frontend
  only presents the data.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-49 — Generated insights endpoint

- **Screen**: `/statistics` insights panel and `/statistics/[domain]` detail pages.
- **Current behaviour**: the frontend derives a few rule-based placeholders
  (overdue tasks, streaks, milestones). These are not personalized insights.
- **Suggested change**: add `GET /api/v1/statistics/insights` returning a list of
  `{ id, domain, type, message, priority }` objects generated by the backend
  from analytics/ML rules.
- **Expected benefit**: genuine, data-driven insights that do not require the
  frontend to know analytic rules.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-50 — Unified activity timeline endpoint

- **Screen**: `/statistics/[domain]` recent activity timeline.
- **Current behaviour**: the frontend merges `completed_at`, `deadline`,
  `entry_date`, `started_at`, `finished_at`, and `created_at` fields from four
  different endpoints to build a chronological activity stream.
- **Suggested change**: add `GET /api/v1/statistics/timeline` returning a
  paginated, sorted list of `{ id, timestamp, domain, title, description }` events.
- **Expected benefit**: simpler frontend code, correct ordering, and a single
  source of truth for the user's activity history.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-51 — Reports endpoint for weekly/monthly/yearly summaries

- **Screen**: `/statistics` reports panel.
- **Current behaviour**: the reports panel (`statistics-reports.tsx`) is a
  placeholder that only shows current-period counts. True weekly, monthly,
  and yearly summaries are not generated anywhere.
- **Suggested change**: add `GET /api/v1/statistics/reports` returning
  `{ weekly, monthly, yearly }` summaries with key highlights, trends, and
  suggested actions.
- **Expected benefit**: users can review their progress over standard periods
  without the frontend synthesizing reports from raw list data.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-40 — Reading content endpoint is not defined (BLOCKER for the Reader workspace)

- **Screen**: `/reading/[id]/read` reader workspace.
- **Current behaviour**: the hub has no endpoint to retrieve a book's chapter
  text, table of contents, or content metadata. Phase 6.2 ships a mock content
  generator in `web/lib/api/reading-content.ts`.
- **Suggested change**: add `GET /api/v1/books/{id}/content` returning the book's
  structured content (chapters, order, plain/markdown text, images). Consider
  a separate lightweight `/api/v1/books/{id}/toc` for the table of contents.
- **Expected benefit**: the reader can move from mock content to real books,
  support multiple formats (ePub, PDF, markdown), and enable proper reading
  progress tracking.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-41 — Reading session / granular progress endpoint

- **Screen**: `/reading/[id]/read` chapter navigation and progress bar.
- **Current behaviour**: the frontend approximates progress by mapping the
  current chapter index to `current_page` via `total_pages`. It cannot record
  session start/end times, duration, or scroll position within a chapter.
- **Suggested change**: add `POST /api/v1/books/{id}/sessions` (or a dedicated
  `/api/v1/reading/sessions` router) accepting `{ chapter_id, start_offset,
  end_offset, duration_seconds }`. Return the updated book with accurate
  `current_page`, `last_opened_at`, and `estimated_time_remaining_minutes`.
- **Expected benefit**: accurate reading analytics, better progress predictions,
  and reliable "continue reading" state.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-42 — Bookmarks, highlights, and notes endpoints

- **Screen**: right-side reader panel placeholders (Bookmarks, Highlights, Notes).
- **Current behaviour**: the frontend has no endpoints to persist bookmarks,
  highlights, or notes.
- **Suggested change**: design endpoints for:
  - `POST /api/v1/books/{id}/bookmarks` — save a position.
  - `POST /api/v1/books/{id}/highlights` — save a text range with quote/context.
  - `POST /api/v1/books/{id}/notes` — attach a note to a chapter or highlight.
- **Expected benefit**: the reader becomes a knowledge-capture tool and can
  feed highlights/notes into the AI context system (chat/journal/memory).
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-35 — Reading API is not defined (BLOCKER for Reading workspace)

- **Screen**: `/reading` workspace.
- **Current behaviour**: the hub has no `/api/v1/reading/` or `/api/v1/books/`
  endpoints. There is no Pydantic DTO, no service, and no storage table for
  books or reading progress.
- **Suggested change**: design and implement `BookCreate`, `BookUpdate`,
  `BookProgressUpdate`, and `BookResponse` DTOs plus a `/api/v1/books/` CRUD
  router and a `/api/v1/reading/` aggregate router for dashboard data.
- **Expected benefit**: the Reading Library can move from mock data to a real,
  data-driven feature.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-36 — Reading list endpoint needs cursor pagination

- **Screen**: `/reading` library grid/list.
- **Current behaviour**: once the user's library grows, a single `limit` is
  insufficient. The frontend currently filters and sorts client-side against the
  full mock dataset.
- **Suggested change**: add `?cursor=…&limit=…` pagination to `GET /api/v1/books/`
  (or `/api/v1/reading/books`).
- **Expected benefit**: bounded payload size as the library grows; stable over
  schema evolutions.
- **Breaking / non-breaking**: non-breaking; default limit preserves current behaviour.

### B-37 — Reading progress needs a dedicated update endpoint

- **Screen**: Book detail view, reading progress cards.
- **Current behaviour**: the frontend mutates `current_page` and `status` via a
  generic `PATCH /api/v1/books/{id}` call. This is fine for small updates but
  does not capture reading-session semantics (start time, end time, duration).
- **Suggested change**: add `POST /api/v1/books/{id}/progress` accepting
  `{ current_page, total_pages?, duration_minutes?, finished?: boolean }` and
  returning the updated book. Optionally support bulk progress import.
- **Expected benefit**: reading sessions can be recorded, statistics can be
  computed, and progress conflicts can be detected.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-38 — Reading search/filter/sort endpoints

- **Screen**: `/reading` search and status filters.
- **Current behaviour**: the frontend scans the loaded book list client-side.
- **Suggested change**: add optional query params to `GET /api/v1/books/`:
  `?status=`, `?search=`, `?sort=`, `?tags=`, `?format=`. Back status filters
  with an index if the library will exceed a few hundred books.
- **Expected benefit**: smaller payloads, faster rendering, and policy that lives
  in one place.
- **Breaking / non-breaking**: non-breaking; new optional params.

### B-39 — Reading statistics endpoint for dashboard summaries

- **Screen**: `/reading` status cards, Mission Control future Reading widget.
- **Current behaviour**: the frontend computes counts (currently reading,
  finished, want to read, recently opened) from the full book list.
- **Suggested change**: add `GET /api/v1/reading/stats` returning
  `{ currently_reading, want_to_read, finished, recently_opened, total_pages_read }`.
- **Expected benefit**: dashboard widgets can render O(1) summaries without
  loading the entire library.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-27 — `/ai/conversations` lacks cursor pagination

- **Screen**: Chat sidebar conversation list.
- **Current behaviour**: `GET /api/v1/ai/conversations` takes a single `limit`.
  As the user accumulates hundreds of conversations the sidebar payload grows
  without bound.
- **Suggested change**: add `?cursor=…&limit=…` pagination, or a lightweight
  `/ai/conversations/recent` for the sidebar and a separate paginated history
  endpoint.
- **Expected benefit**: bounded payload; scalable infinite-scroll list.
- **Breaking / non-breaking**: non-breaking; default limit preserves current
  behaviour.

### B-28 — No endpoint to rename or delete a conversation

- **Screen**: Chat sidebar / conversation header (future).
- **Current behaviour**: the hub can create and read conversations, but there is
  no `PATCH /ai/conversations/{id}` for title edits or
  `DELETE /ai/conversations/{id}` for removal.
- **Suggested change**: add update (title) and delete endpoints for conversations.
- **Expected benefit**: users can manage long conversation histories without
  clutter.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-29 — No endpoint to search conversation history

- **Screen**: Chat sidebar search (future).
- **Current behaviour**: clients must fetch and scan all conversations locally.
- **Suggested change**: add `GET /api/v1/ai/conversations?search=…` backed by
  an FTS index on conversation titles / messages.
- **Expected benefit**: fast history retrieval across years of chats.
- **Breaking / non-breaking**: non-breaking; additive query param.

### B-30 — Streaming endpoint does not expose a per-message id until the final chunk

- **Screen**: Chat streaming response.
- **Current behaviour**: intermediate chunks carry only `delta`. The final chunk
  carries the full assistant message. If a connection drops after the first
  delta, the client has no stable id for the partial message.
- **Suggested change**: include a stable `message_id` field on every stream chunk
  (or on the first chunk) so the client can key optimistic messages correctly.
- **Expected benefit**: robust incremental rendering and retry logic.
- **Breaking / non-breaking**: additive field in the chunk schema.

## Phase 5.2 snapshot

### B-31 — Partial assistant messages are lost when the user cancels a stream

- **Screen**: Active conversation view.
- **Current behaviour**: cancelling a stream aborts the request client-side. The
  partially streamed text disappears and the conversation has no record of the
  unfinished assistant message.
- **Suggested change**: either (a) persist partial assistant messages and expose
  them via `GET /api/v1/ai/conversations/{id}`, or (b) add a `POST
  /api/v1/ai/conversations/{id}/abort` the frontend can call before tearing down
  the stream so the backend can save the partial message.
- **Expected benefit**: users can stop generation without losing the words that
  already streamed; retry/regenerate can continue from the partial state.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-32 — Streaming error chunk schema is implicit

- **Screen**: Active conversation view / new chat page.
- **Current behaviour**: the final chunk may carry an `error` string, but the
  client maps it to a generic `ApiError` because no structured code, retryable
  flag, or details are provided.
- **Suggested change**: document or extend the stream chunk to include
  `error_code`, `retryable: boolean`, and `details` so the UI can show targeted
  recovery actions.
- **Expected benefit**: better error UX (e.g. rate-limit vs. model offline) and
  more reliable retry logic.
- **Breaking / non-breaking**: additive; keep `error` string for compatibility.

### B-33 — No per-message or per-conversation metadata for context visibility

- **Screen**: Chat context panel / message footers.
- **Current behaviour**: `ChatMessageOut` does not expose token counts,
  referenced memories, tasks, journal entries, or tool calls. The UI has to
  render neutral placeholders.
- **Suggested change**: enrich `ChatMessageOut` (and optionally the stream
  chunk) with `prompt_tokens`, `completion_tokens`, `referenced_memories`,
  `referenced_tasks`, `referenced_journal_entries`, and `tool_calls`.
- **Expected benefit**: the context panel can display real provenance; users can
  understand why Orovi said what it said.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-34 — No endpoint summarizing the conversation-level context used for a turn

- **Screen**: Chat context panel.
- **Current behaviour**: the backend builds context internally, but the client
  cannot show a summary of what was injected into the prompt.
- **Suggested change**: add `GET /api/v1/ai/conversations/{id}/context` (or
  include a `context_summary` in the final `ChatResponse`) describing the
  sources included: memory count, journal entries, tasks, goals, and tools.
- **Expected benefit**: transparency; users see how much of their own data
  influenced a response.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-15 — Projects API is not defined (BLOCKER for Projects workspace)

- **Screen**: `/projects` workspace.
- **Current behaviour**: the hub has no `/api/v1/projects/` endpoints. There is
  no Pydantic DTO, no service, and no storage table.
- **Suggested change**: design and implement `ProjectCreate`, `ProjectUpdate`,
  and `ProjectResponse` DTOs plus a `/api/v1/projects/` CRUD router.
- **Expected benefit**: the Projects workspace can move from a placeholder to a
  real, data-driven feature.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-16 — Goals API is not defined (BLOCKER for Goals workspace)

- **Screen**: `/goals` workspace.
- **Current behaviour**: the hub has no `/api/v1/goals/` endpoints. There is
  no Pydantic DTO, no service, and no storage table.
- **Suggested change**: design and implement `GoalCreate`, `GoalUpdate`,
  `MilestoneResponse`, and `GoalResponse` DTOs plus a `/api/v1/goals/` CRUD router.
- **Expected benefit**: the Goals workspace can move from a placeholder to a
  real, data-driven feature.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-17 — Task list endpoint has no server-side filtering, sorting, or pagination

- **Screen**: `/tasks` workspace list.
- **Current behaviour**: `GET /api/v1/tasks/` returns every task assigned to the
  caller. The frontend filters and sorts client-side.
- **Suggested change**: add optional query params `?status=`, `?priority=`,
  `?sort=`, `?search=`, and `?limit=/?cursor=` to `/api/v1/tasks/`.
- **Expected benefit**: smaller payloads, faster list rendering, and policy that
  lives in one place.
- **Breaking / non-breaking**: non-breaking; new optional params.

## Phase 8.1 snapshot

### B-52 — User profile management endpoint (BLOCKER for editable profile)

- **Screen**: `/settings/profile`.
- **Current behaviour**: the hub has no `GET/PUT /api/v1/users/me` endpoint. The
  frontend can only display the current principal and cannot persist profile
  changes such as display name, username, timezone, language, or subscription.
- **Suggested change**: add `GET /api/v1/users/me` and `PUT /api/v1/users/me`
  returning `{ profile_id, display_name, username, email, timezone, language,
  subscription }` and accept the same shape for updates.
- **Expected benefit**: profile settings become real and data-driven; users can
  update how they appear in Orovi.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-53 — Notification preferences endpoint (BLOCKER for notification settings)

- **Screen**: `/settings/notifications`.
- **Current behaviour**: the hub has no notification-preferences endpoint. The
  frontend stores notification toggles locally, so they do not sync across
  devices and cannot be honored by backend-driven pushes.
- **Suggested change**: add `GET/PUT /api/v1/users/me/notifications` returning
  `{ desktop, email, reminders, sound }` booleans.
- **Expected benefit**: notification preferences are owned by the backend and can
  be applied consistently across devices.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-54 — Session and device management endpoint (BLOCKER for security settings)

- **Screen**: `/settings/privacy`.
- **Current behaviour**: the hub does not expose active sessions or registered
  devices. Users cannot see or revoke other sessions from the UI.
- **Suggested change**: add `GET /api/v1/auth/sessions` returning active
  sessions/devices with `{ id, device_name, last_active_at, ip_hint }` and
  `DELETE /api/v1/auth/sessions/{id}` to revoke a single session.
- **Expected benefit**: users can audit and revoke access, a core security
  feature.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-55 — AI personalization endpoint (BLOCKER for AI preferences)

- **Screen**: `/settings/ai`.
- **Current behaviour**: the hub has no endpoint to store a user's AI model,
  streaming, or memory preferences. The frontend keeps them locally.
- **Suggested change**: add `GET/PUT /api/v1/users/me/ai-preferences` returning
  `{ default_model, streaming_enabled, memory_enabled }`.
- **Expected benefit**: AI behaviour is consistent across devices and can be
  honored by the chat service.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-56 — Account and subscription endpoint (BLOCKER for account management)

- **Screen**: `/settings/account`.
- **Current behaviour**: the hub has no single account/status endpoint. The
  frontend infers status from the principal and cannot show plan details,
  billing, or subscription status.
- **Suggested change**: add `GET /api/v1/users/me/account` returning
  `{ plan, subscription_status, created_at, last_login_at }`.
- **Expected benefit**: the Account page can display honest, backend-owned
  status and link to billing flows.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-57 — Password and connected-services endpoints (BLOCKER for security settings)

- **Screen**: `/settings/privacy`.
- **Current behaviour**: the hub has no password-change or connected-services
  endpoints exposed to the browser.
- **Suggested change**: add `POST /api/v1/auth/change-password` and
  `GET/DELETE /api/v1/users/me/connected-services`.
- **Expected benefit**: users can manage credentials and integrations from the
  settings UI.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-58 — Data export endpoint (BLOCKER for privacy settings)

- **Screen**: `/settings/privacy`.
- **Current behaviour**: the hub has no endpoint to request a data export.
- **Suggested change**: add `POST /api/v1/users/me/export` to enqueue an export
  and `GET /api/v1/users/me/export/{id}` to download the resulting archive.
- **Expected benefit**: users can exercise their right to access their data.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

### B-59 — Account deletion endpoint (BLOCKER for privacy settings)

- **Screen**: `/settings/privacy`.
- **Current behaviour**: the hub has no endpoint to delete a user account.
- **Suggested change**: add `POST /api/v1/users/me/delete` with a confirmation
  challenge and a delayed/reversible execution window.
- **Expected benefit**: users can permanently remove their account and data.
- **Breaking / non-breaking**: additive.

## Phase 10.2 snapshot

### B-96 — Sync engine for queued offline writes (BLOCKER for read-write offline support)

- **Screen**: Any screen where the user creates or edits data while offline.
- **Current behaviour**: the frontend detects offline state but has no mechanism
  to queue mutations. Writes fail immediately when the device is offline.
- **Suggested change**: add an outbox-style sync endpoint such as
  `POST /api/v1/sync/outbox` that accepts a batch of pending mutations with
  client-generated ids and timestamps. The backend should validate, deduplicate,
  and apply them on the server.
- **Expected benefit**: users can continue creating tasks, journal entries, and
  notes offline and have them sync automatically when connectivity returns.
- **Breaking / non-breaking**: additive.

### B-97 — Conflict resolution strategy for offline edits (BLOCKER for read-write offline support)

- **Screen**: Any editing screen where the same entity may be modified offline
  on multiple devices or by another user.
- **Current behaviour**: there is no documented strategy for resolving divergent
  edits.
- **Suggested change**: choose and document a conflict-resolution policy
  (last-write-wins with `updated_at`, vector clocks, or CRDTs). Expose the
  chosen strategy via a stable error code when a conflict is detected.
- **Expected benefit**: clients can surface clear conflict UI instead of
  silently overwriting data.
- **Breaking / non-breaking**: additive.

### B-98 — Delta sync / ETag support for offline reconciliation (BLOCKER for efficient offline sync)

- **Screen**: Dashboard, journal, reading, and task workspaces after reconnecting
  from offline.
- **Current behaviour**: clients must refetch entire entity lists after going
  offline.
- **Suggested change**: add `ETag` / `If-None-Match` or cursor-based delta
  endpoints (e.g. `GET /api/v1/sync/delta?since=...`) so clients can request
  only the changes since their last known sync point.
- **Expected benefit**: faster reconciliation, lower bandwidth, and better
  battery life on tablets.
- **Breaking / non-breaking**: additive.

### B-99 — Outbox endpoint for pending offline mutations (BLOCKER for offline write support)

- **Screen**: Any screen with a "save" action while offline.
- **Current behaviour**: there is no endpoint to record pending mutations from
  the client.
- **Suggested change**: add `POST /api/v1/sync/outbox` accepting a batch of
  operations such as `{ type: "task/create", id, payload, client_timestamp }`.
  Return a confirmation token for each pending operation.
- **Expected benefit**: the frontend can queue mutations locally and submit them
  in one batch on reconnect.
- **Breaking / non-breaking**: additive.

### B-100 — Attachment synchronization and resumable uploads (BLOCKER for offline journal media)

- **Screen**: Journal editor attachments, voice memos, images.
- **Current behaviour**: there is no attachment endpoint; offline media uploads
  are impossible.
- **Suggested change**: add resumable, idempotent upload endpoints with support
  for partial retries (e.g. `POST /api/v1/attachments` with `Content-Range` or
  presigned multipart URLs). Link attachments to journal entries via a stable
  reference id.
- **Expected benefit**: users can attach media while offline and have uploads
  resume automatically on reconnect.
- **Breaking / non-breaking**: additive.

### B-101 — Device-level revision history for divergent offline edits (BLOCKER for robust offline editing)

- **Screen**: Journal editor, task editor, and other long-form editing screens.
- **Current behaviour**: the backend bumps `revision_id` per save but does not
  expose a revision history or a way to merge divergent edits from offline
  clients.
- **Suggested change**: store per-device revision history and expose
  `GET /api/v1/journal/{id}/revisions` and `POST /api/v1/journal/{id}/revisions/{id}/merge`.
  Generalize to tasks and reading notes where applicable.
- **Expected benefit**: clients can detect and reconcile divergent edits without
  losing work.
- **Breaking / non-breaking**: additive.

