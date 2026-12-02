# Development Log

Chronological record of completed work on Orovi. Each entry names the
slice, the rationale, the high-level implementation, the validation, and
the artifacts (commits, PRs, ADRs).

---

## 2026-09-07 — Market-research docs reconciled with external research

**Slice:** Added a dated "Update — 2026-09-07" section to each of the seven
`docs/market-research/*.md` documents, reconciling the 2026-07-28 baseline
analysis with the shipped product state and external market research.

**Rationale:** The baseline analysis predates the launch-prep push and
missed several risks that external research surfaced: the brand-name risk
itself (now mitigated by the Orovi rename), the teens + AI-companion
regulatory environment (Replika FTC complaint, Character.AI lawsuits,
HBS emotional-harm research), the unproven willingness-to-pay for
local-first consumer AI (the whole ecosystem is free/open-source), the
8B-class local-model quality ceiling, and the crowding of the "life OS"
category. It also documents where the shipped build diverged from the
analysis' own recommendations (10+ features vs. 4, no cloud fallback, no
pricing) and that the signup → handshake funnel has never seen a real
non-founder user.

**Implementation:** Seven targeted insertions (executive summary, market
size, competitor analysis, value proposition, SWOT/critique, MVP/
monetization, launch strategy); stale test count in `05` updated (97 →
210 hub + 1,142 web).

**Validation:** Markdown-only edits; verified all seven update sections
landed via grep. No code changed, no tests affected.

---

## 2026-09-07 — AI settings endpoint (B-55) + Settings UI wired

**Slice:** Added `GET /api/v1/ai/settings` and `PATCH /api/v1/ai/settings`
to the hub (`presentation/api/v1/ai.py`, DTOs `AISettingsOut` /
`AISettingsUpdateIn` in `application/dto/ai_dto.py`), backed by the
existing `AISettingsService` (per-profile row, defaults until first
edit). Wired the web Settings → AI page to the real endpoint
(`web/lib/api/ai-settings.ts`, rewritten `ai-settings-client.tsx`),
replacing the disabled placeholder model dropdown (B-55) with a live
one that loads the active model and persists changes on select.

**Rationale:** AI.md claims users can switch models through Settings,
but the endpoint and wiring did not exist — the dropdown was disabled
awaiting B-55. The service already had `get_or_default` / `update`, so
this closed a documented product gap with a contained change.

**Validation:** hub pytest 218 passing (added 4 integration tests:
get-defaults, patch-persists, out-of-bounds temperature 422, empty
model 422). Web typecheck clean; 1,146 vitest tests passing.

**Note:** an unrelated concurrent edit to the statistics pages
briefly broke the web typecheck mid-session; it resolved itself and
the full suite is green at the end.

---

## 2026-09-07 — Default local model upgrade (llama3.1 → qwen3:8b) + coaching prompt

**Slice:** Upgraded the default local model from `llama3.1` to
`qwen3:8b` (Qwen3 8B) across hub settings (`settings.py`,
`aisettings_service` fallbacks), `.env.example` and the live `.env`,
the settings-UI model list, the fake provider, tests, and docs (AI.md,
Launch-Report, agent-ops, API spec). Tuned the hub system prompt
(`SYSTEM_PROMPT_BASE` in `application/ai/prompts.py`) to the
calm-coach voice: grounded in user data, one small concrete next step,
never shame or hustle language, "I don't see that in your journal yet"
instead of guessing. Added ADR-013 (cloud-AI guardrails).

**Rationale:** llama3.1 is an early-2024 8B model; Qwen3 8B is the
current same-footprint class with measurably better instruction
following and writing — the highest-leverage improvement to the daily
coaching experience. The hub prompt (not the unused web companion
prompt) is what every served chat turn actually uses.

**Validation:** hub pytest (unit + application + integration) and web
typecheck + vitest all green after the change.

**Operator note:** run `ollama pull qwen3:8b` on the hub before
restarting; `.env` was updated so the new default takes effect
immediately.

---

## 2026-09-07 — Branding sweep: Orovi → Orovi (name-risk removal)

**Slice:** Renamed the product's user-facing and public brand from **Orovi**
to **Orovi** across the whole repo: docs, web UI copy, AI system prompts,
Tauri shell (product name, bundle id `com.orovi.desktop`, data dir
`~/.local/share/orovi`, `orovi.db`), npm scopes (`@orovi/web`,
`@orovi/desktop`), PWA manifest id + icons (`orovi-icon-*.png`),
localStorage/outbox keys (`orovi.*`), the `OroviOrb` component (renamed
from `orovi-orb`), social URLs (`orovi.app` / `orovi.local`), and tests.

**Rationale:** Market + naming research flagged two acute risks with the
Orovi name: (1) an existing same-category "Orovi: Habit Builder & Tracker"
app on the App Store, and (2) the Feb 2026 Orovi Collective → Vyra
rebrand — sustained backlash over commercial use of the Māori word, with
te Taura Whiri i te Reo Māori advising against trademarking Māori words.
Orovi is a distinctive, non-cultural name that already matched the
internal Python package (`orovi`), so the sweep also fixes long-standing
doc drift (docs claimed the package was `orovi` while the code and
Alembic dir were `orovi`).

**Implementation:** Case-aware sweep (`Orovi`→`Orovi`, `orovi`→`orovi`)
across ~600 text files; genuine filesystem paths
(`/home/imarchitasthana/Projects/Orovi/...`, `Orovi.xcodeproj`,
`Orovi/Orovi/hub`) restored; `orovi-orb.{tsx,test.tsx}` and
`orovi-icon-*.png` renamed to `orovi-*`; release artifact renamed.
Provisioned dev-account credentials (`ceo@orovi.local` /
`OroviCEO2026!`) kept unchanged — they are real Supabase accounts, not
branding.

**Validation:** hub `pytest tests/unit tests/application` → 147 passed;
web `tsc --noEmit` clean; vitest 214 files / 1142 tests passed. Grep
audit shows no remaining user-facing `orovi` references (only restored
paths and gitignored artifacts).

---

## 2026-08-18 — X API key walkthrough (the last launch dependency)

**Slice:** Remove the remaining friction between the built social
pipeline and a live post — a one-sitting, step-by-step guide that turns
any X account into four keys in `hub/.env`. The pipeline itself has been
built and tested for weeks; this is the operator path to actually firing
it.

**Rationale:** The Launch-Report's only real remaining ask is "drop the
social keys in". That sounds trivial until you hit X's console — the
2026 pay-per-use pricing, the Read-and-Write permission requirement, the
token-regeneration gotcha, and the "shown only once" credential display
each eat a session on their own. A guided walkthrough collapses that to
~20 minutes.

**Implementation:** `docs/x-api-setup.md` — console signup → app
creation → API Key/Secret capture → "Read and Write" user-auth settings
→ access-token generation → exact `hub/.env` block → dry-run
verification → the live launch command. Includes the 2026 pay-per-use
cost math (verified against docs.x.com: $0.015/post, $0.20/post-with-
URL; launch week ≈ $0.50), the permission-change-invalidates-token trap,
a troubleshooting table (401/403/429, literal `[url]`), and security
notes. Wired into `Launch-Report.md` §6 (remaining ask #1 now links the
doc) and `Marketing.md` §4.

**Validation:** key names cross-checked against `config/settings.py` and
`.env.example`; the `[url]`-token behaviour confirmed in
`social_service.render_content` (preserved verbatim when
`SOCIAL_LAUNCH_URL` unset — the doc tells operators to set it);
`hub/.env` confirmed gitignored. No code changes — docs only, no tests
to run.

---

## 2026-08-18 — Customer support: tickets, inbox CLI, privacy-safe diagnostics

**Slice:** The board asked to "add customer support". Shipped the full
in-repo surface in one pass: a support page in the app, a stored ticket
inbox on the hub, a triage CLI, and — the Orovi-flavoured piece — a
diagnostics payload that supports debugging *without* ever touching user
content.

**Implementation:**

1. **Storage** — `SupportTicket` model (`support_tickets` table,
   deliberately NO `SyncMixin`: tickets travel to the makers, never to
devices; closing sets `status`/`resolved_at`, no soft-delete). Alembic
migration `9f41a7c2d3e5`; pinned in the migration test's expected set.
2. **Service** (`application/support/support_service.py`) — create /
   list (newest first, optional status filter) / close via the primary
   `TableStore`; `diagnostics()` builds the privacy-safe payload.
3. **API** (`/api/v1/support/*`) — POST /tickets, GET /tickets
   (`?status=`), PATCH /tickets/{id}/close, GET /diagnostics; wired in
   `main.py` + container.
4. **CLI** (`scripts/support_inbox.py`) — list/show/close/export
   without a server (reads the store, same pattern as calm_metrics).
5. **Web** — `lib/api/support.ts` (Zod schemas + apiCall wrappers),
   `/support` page (FAQ accordion, validated ticket form, Copy
   diagnostics button), and the sidebar "Help" link repointed from the
   dead `/help` to `/support` (pre-existing broken link).
6. **Docs** — `docs/support.md` runbook: ticket flow, triage table,
   the non-negotiable diagnostics privacy contract, common tickets.

**Bug found en route:** the hub's 422 handler serialized
`exc.errors()` raw, so any custom field validator raising `ValueError`
(which lands in `ctx.error` as an object) blew up into a 500-class
TypeError at response time. Fixed with `jsonable_encoder` — a latent
defect that protects every future endpoint with custom validators.
Also wrapped one pre-existing E501 in `all_models.py` left by the
uncommitted goals work.

**Validation:** ruff + mypy strict clean on all touched files; full
suite **206/206** (+13: 8 unit + 5 integration) including the alembic
upgrade test; CLI smoked against the real DB (empty inbox, export,
bad-id exit 2); `/support` compiles and serves 200 with zero type errors
in the new files (the web app has 297 pre-existing typecheck errors in
unrelated in-progress surfaces — none in support).

---

## 2026-08-18 — Agent audit pass: resume bug, wrong-cwd UX, guardrails

**Slice:** Self-audit of the previous three deliverables (X walkthrough,
key diagnostic, desktop shell) — fix real defects, harden edge cases,
and write down the operating rules so future sessions don't repeat
them.

**Defects found and fixed:**

1. **Model download resume corruption (desktop).** If a server answers a
   `Range` resume request with `200 OK` instead of `206`, the code would
   append fresh bytes onto a stale `.part` — a silently corrupted model.
   Extracted the decision into a pure `resume_after_response(status,
   part_len)` (206/416 keep, 200 → restart at 0, else error) that
   discards the partial file when the server restarts. 5 new Rust unit
   tests (including the corruption case and a `hex()` check) — run under
   `cargo test` on the first Rust-capable machine.
2. **Wrong-cwd silent lie (diagnostic).** `check_social_keys.py` run
   from the repo root printed an all-missing verdict because Settings
   reads `.env` from cwd. Now fast-fails with `error: hub/.env not
   found — run from hub/`, and the script inserts its own dir onto
   `sys.path` so the friendly message actually renders instead of a
   ModuleNotFoundError.
3. **Control-character keys (diagnostic).** Newline/control chars in a
   key are now INVALID (copy-paste corruption), not a soft warning.
4. **Frontend hard crash (desktop).** `index.html` opened outside the
   Tauri shell died on `window.__TAURI__` TypeError — now renders a
   readable "run inside the desktop app" message.
5. **Unverified doc claim.** The walkthrough's "no review queue, console
   activates immediately" is now hedged (X has changed this before).

**Edge-case pass:** unicode keys, whitespace-only, newline injection,
empty, 500-char, and normal values all classified correctly.

**Guardrails + memory (`docs/agent-ops.md`, linked from docs/README):**
codified the hard limits (no >1 GB model downloads without asking — the
FLUX lesson; no `--live` posts; no global installs; no paid signups),
the memory (Orovi vs `orovi` branding, 2026 X pricing, SD-Turbo over
FLUX on CPU, stack bring-up, cwd/.env trap, stale `.next` fix) and cost
rules (prefer cheap verification: suite is ~5 s).

**Validation:** ruff + mypy strict clean; full suite **193/193 in
4.2 s**; `node --check` clean. Timings measured for the speed audit:
ruff 27 ms, mypy 318 ms, suite 5.7 s wall. No money-spending paths
added (the only paid operations — X posts and `--live-verify` reads —
remain behind explicit flags).

---

## 2026-08-18 — Desktop shell scaffold + X key diagnostic

**Slice:** Close the two remaining in-repo launch gaps in one pass: a
way for operators to *verify* the social keys before the first live post,
and the first concrete step toward "ship like an app" — a Tauri v2
desktop shell with window setup, per-user data dir, and the
download-on-first-run flow for the local LLM.

**Workstream 1 — key diagnostic (`hub/scripts/check_social_keys.py`):**
validates the four `SOCIAL_X_API_*` values in `hub/.env` locally
(missing / placeholder / whitespace / length / charset checks, plus
`SOCIAL_ENABLED`, `SOCIAL_PROVIDER`, `SOCIAL_LAUNCH_URL` switch
warnings) with `--live-verify` proving the keys via a signed read-only
`GET /2/users/me` (posts nothing, ~$0.005 on pay-per-use). Exit codes:
0 ready, 1 local failure, 2 live failure. To reuse the OAuth machinery a
public `build_oauth_header()` helper was added to
`x_api_v2_provider.py` (publish path refactored onto it; pinned by a new
round-trip test asserting the RFC vector signature percent-encoded into
the header). 8 new unit tests.

**Workstream 2 — desktop shell (`desktop/`, Tauri v2):**
`src-tauri/src/` has `db.rs` (guaranteed per-user app-data dir
`~/.local/share/orovi`, SQLite path for `DATABASE_URL`), `runtime.rs`
(the typed hub env contract: data dir, database URL, Ollama base URL,
`OROVI_ENV=desktop`, active model), and `model_download.rs` (Qwen2.5 3B
Q4_K_M ~1.9 GB, HTTPS stream with `Range` resume, streaming SHA-256,
trust-on-first-use pinning in `installed.json`, progress emitted as
`model://progress` events, cancel via shared atomic state). Commands:
`data_dir`, `database_path`, `model_status`, `start_download`,
`cancel_download`, `runtime_config`. A no-build first-run bootstrapper UI
(`index.html` + `src/main.js`, warm-minimal dark theme) shows model
status and drives the download. Window: 1280×800 (min 960×600),
centered, locked-down CSP (`default-src 'self'`, IPC-only connect).
`tauri.conf.json` validated by the Tauri CLI 2.11.4; `npm run icon:gen`
produced the full icon set (`icon.icns`/`icon.ico` + sizes) from a
reproducible Pillow-generated `app-icon.png`.

**Rationale:** the social pipeline was tested but unverifiable without
posting; the diagnostic makes the walkthrough's "verify before live"
step a command. And every board review has flagged "ship like an app"
as the natural next milestone — the shell is that milestone's first,
smallest, fully-specified slice: the pieces a user actually touches
(window, data location, model install) with the launcher work scoped to
`runtime.rs`.

**Validation:** ruff + mypy strict clean; new unit tests green (8 key
checks + 1 OAuth round-trip). Tauri CLI reports the project healthy; the
Rust code targets stable v2 APIs but **could not be compiled here** —
this dev box lacks the Rust toolchain (and webkit2gtk-4.1/rsvg2), which
are documented as prerequisites in `desktop/README.md`. First `cargo
check` is expected on a machine with Rust installed.

---

## 2026-08-17 — Launch window: goals, SEO, essays, social pipeline, image set, branding

**Slice:** The pre-launch go-to-market push. Six workstreams, all
completed in this window, in service of one goal: a launchable product
with a real marketing surface and a publishing machine behind it.

**Workstreams:**

1. **Goals milestone rollup** — `progress_percent` is now computed
   from completed milestones (weighted average) on the hub
   (`goal_service.py`), with a backfill script
   (`scripts/backfill_goal_progress.py`) for pre-existing goals. Web UI
   end-to-end: create, reorder, complete milestones; related-task
   linking surfaced. Goals API returns real data with tests.

2. **SEO surfaces** — `config/site.ts` URL became env-driven
   (`NEXT_PUBLIC_APP_URL`) so sitemap/OG/canonicals emit production
   URLs instead of hardcoded localhost. `app/robots.ts` now derives its
   disallow list by enumerating the `app/(app)/` route group at build
   time (was 6 of ~21 gated surfaces). `/sitemap.xml` and `/robots.txt`
   verified live (200s, well-formed).

3. **Launch essays** — the two Marketing.md posts upgraded to
   launch-quality essays ("Why your journal shouldn't train a model",
   "The case for a local AI companion") with a Keep-reading cross-link
   block for internal linking; both live with article OG metadata.

4. **Social posting pipeline** — Marketing.md §6 drafts became a real
   publishing system: `application/social/launch_calendar.py` (day-
   offset schedule, `[url]` substitution), two providers in
   `infrastructure/social/` (hand-rolled OAuth 1.0a HMAC-SHA1 for X API
   v2 — pinned against the OAuth Core 1.0a worked-example vector — plus
   a webhook provider), `GET/POST /api/v1/social/*` router, and
   `scripts/publish_social.py` dry-run CLI. Dry-run never touches the
   network; real publish without keys fails closed (503
   `social_not_configured`); production refuses to boot with
   `SOCIAL_ENABLED=true` and missing keys. 21 new tests.

5. **Launch image set** — self-hosted image generation on the hub.
   FLUX.1-schnell (8.3 GB) was trialed first but was too heavy for the
   "runs on your hardware" promise (11 GB RAM, ~30 min/image on CPU);
   pivoted to **SD-Turbo** (~2.7 GB total, 2.3 GB RAM, ~3 min/image)
   via koboldcpp in Docker (`docker-compose.images.yml`,
   `scripts/fetch_sd_models.sh`, `scripts/generate_launch_images.py`).
   Generated all 8 images in ~26 min: 4 product (1200×630), 3 video
   covers (720×1280), and the production `web/public/og-image.png`
   (1200×630) — `site.ts` now points at the PNG. Superseded FLUX
   models (11 GB) deleted.

6. **Branding sweep** — repo mixed `Orovi` / `Orovi`. All user-facing
   and public surfaces renamed to Orovi: AI system prompts (every chat
   response), FastAPI title/description, offline page, both READMEs,
   package metadata, env template headers, sw.js cache name (bumped to
   v1.4.0), and internal docstrings. Deliberately left: the `orovi`
   Python package name, `OROVI_ENV` / `DATABASE_URL` paths, Docker
   service names, and `OroviErrorCode` TS types (internal identifiers;
   renaming is churn with no user benefit).

7. **Calm-metrics content series** — `docs/calm-metrics-series.md`: the
   weekly compounding-asset plan (8-week arc, format rotation, data
   hooks, privacy rule) with three ready-to-post starter pieces, plus
   `hub/scripts/calm_metrics.py` — a CLI that reads the local SQLite DB
   and renders the weekly card + X-ready "week in one sentence" snippet
   (no server needed; `--json` / `--week-end` / `--profile` flags). 5
   new unit tests against a fake store.

8. **Full-stack smoke pass + device-register hardening** — brought the
   whole stack back up (Supabase 12 containers, Ollama llama3.1, hub,
   web) and exercised every surface live: sign-in → device handshake →
   principal endpoints (auth/me, tasks, journal, goals, ai/health,
   ai/models, social/calendar — all 200), AI chat streaming with a real
   conversation id, and the full public web sweep (landing, both
   essays, sitemap 4 locs, robots 25 disallows, og:image PNG). The pass
   caught one real bug: `POST /auth/device-register` accepted an
   arbitrary `platform` string and 500'd with `internal_error` when it
   hit the `ck_devices_platform` CHECK constraint. `platform` is now
   typed as the `DevicePlatform` enum in the DTO, so invalid values
   fail with a clean 422 (`validation_error`) before the DB layer. 3
   new integration tests pin the behaviour (invalid enum → 422,
   injection string → 422, valid enum → passes body validation).

**Validation:**

* Hub suite **175/175** passing (includes the 21 social tests; the
  branding sweep updated the one test that pinned "Orovi" in the AI
  system prompt).
* Ruff + mypy strict clean on all touched modules.
* Web typecheck clean; sitemap/robots/essays/OG verified live against
  the dev server; og:image renders the 1200×630 PNG.

---

## 2026-07-28 — Phase 5 Production Readiness Close-out: Journal Feature

**Slice:** Last-mile bug-erase + validation sweep on the Phase 5
Journal backend. No new architecture; only verified correct
behaviour, fixed concrete defects, and pinned the contract with
tests.

**Validation results (clean run):**

* `ruff check src tests` — All checks passed (92 files).
* `ruff format --check src tests` — 92 files already formatted.
* `mypy --strict src` — Success: no issues found in 73 source files.
* `pytest -q hub/tests` — **137 passed**, 9 warnings, in ~4 s.
* `pytest hub/tests/integration/test_alembic.py` — upgrade/downgrade/
  upgrade cycle on a fresh SQLite database succeeds and the
  expected ``journal_entries`` + ``journal_entries_fts`` (+ its
  five internal FTS5 bookkeeping tables) are created.
* `pytest hub/tests/unit/test_journal_service.py` — 15/15 pass.
* `pytest hub/tests/unit/test_extraction_pipeline.py` — 14/14 pass.

**Bugs fixed:**

1. **JournalService SyntaxError (file would not parse).**
   `hub/src/orovi/application/journal/journal_service.py` —
   the comma-former-spot between `_find_for_date` and `_create`
   had two statements on one line: the `return ... else None`
   followed by an `async def _create(...)` without a separating
   newline. Separated them; the file now parses and the journal
   module imports cleanly.

2. **FTS5 search silently returned 0 rows.**
   `JournalService.search` bound the ``je.profile_id = :pid``
   filter as ``str(profile_id)`` (hyphenated 36-char UUID).
   SQLAlchemy 2.0 stores ``Uuid`` columns on SQLite as
   ``CHAR(32)`` containing the hex form with NO hyphens, so the
   JOIN key never matched and the query returned an empty
   result. Bounds are now ``profile_id.hex`` (32-char hex). Same
   safe contract is documented inline.

3. **FTS5 hits returned JSON as raw strings.**
   ``_hit_to_dict`` projected ``journal_entries_fts`` rows via a
   raw ``text(...)`` query so ``row.tags`` and
   ``row.entry_metadata`` arrived as JSON-encoded strings rather
   than parsed lists / dicts. The route layer's ``isinstance``
   guard correctly filtered the bogus shape out — but every hit
   carried ``None`` for both fields. Added an in-module
   ``_decode_json`` helper that JSON-decodes strings, pass-through
   for already-decoded scalars (so legitimate scalar tags are not
   silently dropped), and recovers from malformed JSON by handing
   the raw string through to the route layer's isinstance check.

4. **FTS5 entry_ids arrived as 32-char hex (no hyphens).**
   Same raw-SQL constraint as JSON. ``_hit_to_dict`` normalises
   them to the canonical hyphenated ``uuid.UUID`` string so the
   DTO contract holds end-to-end.

5. **Calendar test had a logical month-miscomputation.**
   `tests/unit/test_journal_service.py::test_calendar_for_month_returns_only_dates_in_window`
   was computing `last_month = today.replace(day=1)` (which is the
   first day of the **current** month, not the previous month)
   and then asserting that a Feb 1 entry appeared in March's
   calendar window — it doesn't. Rewrote the test using
   `(today.year, today.month - 1)` with the January → December-of-
   previous-year edge case, and asserted that the prev-month
   calendar correctly contains the prev-month entry and nothing
   from outside that window.

6. **Alembic test fixture was cwd-dependent.**
   `tests/integration/test_alembic.py::_alembic_config_for_url`
   loaded `hub/alembic.ini` but did not pin `script_location`,
   which alembic resolves against the cwd. Running pytest from
   the project root (not from inside `hub/`) failed with
   ``Path doesn't exist: alembic``. The test is now cwd-independent
   by pinning `script_location` to the absolute `repo_root / "alembic"`
   path. Verified by running the alembic test from the project root.

7. **mypy strict failed on `tokens.py` (pre-existing).**
   `src/orovi/infrastructure/security/tokens.py` had three
   `Returning Any` errors at the python-jose boundary
   (`jwt.encode` returns ``str`` but its stub is ``Any``;
   `jwt.decode` returns ``dict[str, Any]`` but its stub is
   ``Any``). Wrapped each boundary in ``cast(...)`` so the
   upstream contract is honoured at our edge. mypy --strict is now
   clean.

8. **Ruff format + lint.**
   A few operator-side minor cleanliness issues
   (`SIM103` invertible condition in `_validate_tuple`; `I001`
   unsorted imports in `test_journal_service.py`; a long-line in
   `tokens.py` after the cast addition). All auto-fixed by
   `ruff format` and `ruff check --unsafe-fixes`.

**Production-readiness audit (Phase 5 Journal):**

* **Race conditions:** None introduced by the fixes. The autosave
  route schedules the extraction task AFTER writing the response;
  the task is pinned in `_inflight` so it cannot be GC'd mid-flight.
* **Async / resource leaks:** None in the diff. (Pre-existing: no
  FastAPI `lifespan` hook drains `_inflight` on shutdown — recorded
  in the Launch Report remaining-risks, NOT implemented in
  this slice.)
* **DB transactions:** `LocalTableStore._insert_sync` /
  `_update_sync` commit; `_mark_extraction_status` reuses the
  same primary store path; FTS5 sync is via DB triggers so
  application-level inconsistency is impossible.
* **Security:** Every journal route goes through
  `get_current_principal`; cross-owner PUT raises `LookupError`
  → HTTP 404 (never leaks existence); stale `revision_id` →
  HTTP 409 (never overwrites canonical). No new auth surface
  introduced.
* **Logging gaps:** `extraction_status` flip + `extraction_run_at`
  stamp provide the durable audit trail. Failure paths log with
  `structlog` ``error=`` keys for incident review.
* **Error handling:** Extraction never raises outside
  `run_for`; provider outage, JSON parse failure, per-tuple
  invalidity, per-tuple store failure are each individually
  caught, logged, and audited via `extraction_status`.
  Autosave PUT is always 200 when the save itself succeeded.
* **Performance:** FTS5 triggers are O(1) per row mutation; the
  autosave read path goes through the indexed `uq_journal_entries_profile_date`
  for today-page; the journal-context fetch uses
  `asyncio.gather` so it does not add wall-clock time on the
  chat-request hot path.
* **Dead code / TODOs:** None in the diff. Two deliberate TODOs
  remain in `extraction_pipeline` for a future Slice:
  `_inflight` graceful-drain and (already noted) the same in
  `JournalService.search` for Supabase `tsvector` portability.
* **Migration safety:** downgrade order verified end-to-end on a
  fresh SQLite (triggers dropped in reverse order, FTS table
  dropped before base table); integration test
  `test_alembic_downgrade_to_base_is_clean` pins this.
* **API consistency:** All journal responses use the standard
  envelope; failure cases use the established failure-envelope
  shape (`code` + `message` + `details`); the autosave
  `revision_id` envelope carries `current_revision_id` exactly
  as the existing failure envelope precedents (`tasks`,
  `memory_importance`).

**Launch Report remaining-risks (NOT fixed in this slice):**

These are pre-existing items that pre-date the diff and were
identified by the launch audit:

* **No FastAPI lifespan hook drains `_inflight` extraction tasks**
  on shutdown. Tasks pinned in the set get silently lost if the
  process exits between PUT and extraction. A recovery scan is
  not implemented today — recorded as a launch-known-issue.
* **`engine.py` and the alembic migration declare FTS5 with
  different tokenizers** — `engine.py` is `unicode61` and the
  migration is `porter unicode61`. Both index correctly but BM25
  scores can shift across the dev-vs-prod border. Worth aligning
  in a follow-up commit BEFORE the journal search is shipped.
* **No request body size limit** on the PUT route. The DTO
  enforces 200 000 chars, but a future DOS-prevention pass
  should add an upstream middleware.

**Files touched in this slice:**

* `hub/src/orovi/application/journal/journal_service.py`
  (syntax fix + FTS5 pid hex + JSON parsing + entry_id canonicalization)
* `hub/src/orovi/application/journal/extraction_pipeline.py`
  (ruff auto-fix)
* `hub/src/orovi/infrastructure/security/tokens.py`
  (mypy strict cast additions)
* `hub/tests/unit/test_journal_service.py` (calendar month logic)
* `hub/tests/integration/test_alembic.py` (cwd-independent `script_location`)
* `docs/API.md` (Journal endpoint reference)
* `docs/Architecture.md` (Journal Engine topology)
* `docs/Database.md` (journal_entries + journal_entries_fts schema)

---

## 2026-07-28 — Phase 4 Batch-1: Production Hardening (Security + Reliability)

**Slice:** Pre-launch audit + hardening pass. No new features; only
bug fixes, secure defaults, observability plumbing, and config doc
completeness.

**Why now:** Phase 3 ships the AI layer and streaming contract but a
full pre-launch audit surfaced six concrete production gaps that had
to close before the hub could serve real traffic:

1. The streaming terminal-error chunk silently emitted ``error="ai_error"``
   instead of the stable ADR-012 code (``ai_unavailable``/``ai_timeout``)
   because the catch block consulted a orovi helper that always
   returned ``RuntimeError``. Clients reading ``error`` as a stable
   contract were getting a non-contract string.
2. ``hub/.env.example`` was missing 11 of the AI tunables ``Settings``
   already declares, so an operator running a real Ollama had no
   template to discover them.
3. The hub emitted no production security headers (HSTS,
   ``X-Content-Type-Options``, ``X-Frame-Options``, ``Referrer-Policy``)
   and had no correlation ID plumbing, so an incident review could
   not stitch a user's request across log lines.
4. There was no CORS configuration surface at all — browser-based
   dashboards could not connect to the hub.
5. ``Settings(cors_allowed_origins=[...])`` silently resolved to ``[]``
   because pydantic-settings' ``alias="..."`` only honours the
   alias key at init; field-name kwargs were dropped. Tests could
   *appear* to pass against a misconfigured ``Settings`` (the
   ``CORS opt-in`` test proved this empirically).
6. CSV env input ``CORS_ALLOWED_ORIGINS=https://a,https://b`` raised
   ``pydantic_settings.exceptions.SettingsError`` outright. An
   operator enabling two origins would have a hub that crashed on
   boot.

**What landed:**

* **Streaming stable code contract restored** —
  ``hub/src/orovi/presentation/api/v1/ai.py``: the terminal-error
  chunk's code map now binds ``exc`` directly and looks up
  ``type(exc)``. The dead ``_last_exc_orovi()`` helper is gone.
  Regression test
  ``tests/integration/test_ai_routes.py::test_chat_streaming_provider_unavailable_uses_stable_error_code``
  pins the contract.
* **Production security headers + correlation ID middleware** —
  ``hub/src/orovi/presentation/api/middleware.py``: two pure-ASGI
  middlewares (``CorrelationIdMiddleware`` and
  ``SecurityHeadersMiddleware``) installed via
  ``install_security_middleware(app, settings)``. Pure ASGI was chosen
  over ``BaseHTTPMiddleware`` because the latter's response buffering
  drops dynamic header mutations that an inner pure ASGI middleware
  (CORS) makes inside a single ``send`` callback — a known Starlette
  limitation. Correlation-id handling:
    * ``X-Request-ID`` accepted only as 8-64 hex characters; anything
      else is replaced with a UUID4 hex (operational breadcrumb, never
      trusted as authority).
    * Bound to a stdlib ``ContextVar`` *and* to
      ``structlog.contextvars`` so per-request ``request_id`` shows on
      every log line.
    * Reset in ``finally`` so concurrent requests on the same task
      cannot read each other's request_id.
* **CORS with deny-by-default** — ``Settings.cors_allowed_origins``
  (CSV-aware via a ``@field_validator``), deny-by-default empty list,
  installed via Starlette's ``CORSMiddleware`` with
  ``allow_credentials=True`` and the four methods we actually use
  (GET, POST, PATCH, DELETE). Fail-fast ``ValueError`` if an operator
  configures ``"*"`` (wildcard + credentials is a CORS-spec violation
  browsers reject).
* **structlog ``merge_contextvars`` wired** —
  ``hub/src/orovi/config/logging.py``: ``merge_contextvars`` is
  the second processor in the chain so every request-scoped log line
  automatically carries ``request_id`` without changing call sites.
* **Settings fix for env list parsing** —
  ``hub/src/orovi/config/settings.py``: ``populate_by_name=True``
  + ``@field_validator("cors_allowed_origins", mode="before")`` that
  splits comma-separated strings, strips whitespace, drops empties,
  and preserves ``"*"`` verbatim. Single-origin env strings,
  multi-origin CSV, and operator-set kwarg names all work uniformly.
* **Operator template completeness** — ``hub/.env.example`` extended
  with the 11 missing AI tunables and the new ``CORS_ALLOWED_ORIGINS=``
  block with operator-friendly comment.
* **Tests** — ``tests/unit/test_security_middleware.py`` (10 tests:
  4 security-header paths, 4 correlation-id paths, 1 CORS deny,
  1 CORS allow, plus the structlog ``request_id`` end-to-end assertion
  and the wildcard+credentials fail-fast guard; previously-running
  tests un-touched), ``tests/unit/test_settings.py`` (8 parametrized
  cases pinning the Settings parser matrix including the pre-fix
  regression scenarios), and
  ``tests/integration/test_ai_routes.py::test_chat_streaming_provider_unavailable_uses_stable_error_code``
  for the streaming contract.

**Validation:**

* ``ruff format --check .`` — clean.
* ``ruff check .`` — All checks passed.
* ``mypy --strict src`` — Success: no issues found in 68 source files.
* ``pytest -q`` — **97 passed**, no failures.
* ``pytest tests/unit/test_security_middleware.py -v`` — 10 tests
  pass (the previously-failing CORS opt-in now green, plus the
  ``request_id`` end-to-end assertion and the wildcard guard).
* ``pytest tests/unit/test_settings.py -v`` — 8 parametrized cases
  all pass.
* Streaming-error regression test pins
  ``done=true error="ai_unavailable"`` for ``AIUnavailableError``.

**Phase 4 remaining (recorded as Launch Report remaining-risks, NOT
implemented in batch-1):**

* Request body size cap (DOS prevention) — unbounded today.
* Per-IP / per-token rate limiting — none.
* Log redaction processor for ``Authorization`` /
  ``SUPABASE_JWT_SECRET`` in exception tracebacks.
* Recorded httpx contract test against a real ``/api/chat`` Ollama
  payload (today the retry invariant is unit-tested only).
* Deploy verification: confirm ``OROVI_ENV=production`` is set in
  ``/opt/orovi-hub/.env`` (the service unit pulls it from
  ``EnvironmentFile``, but the value must land in the env file before
  the production guard rails fire).

---

## 2026-07-28 — Phase 3 Close-Out: Local AI Layer + Memory Engine

**Slice:** Phase 3 surface — local Ollama-backed chat, long-term memory,
on-demand summaries, NDJSON streaming transport, AI settings.

**Why now:** Phase 1 sealed the foundation and Phase 2 Slice 1 sealed
the storage layer segregation; the next user-visible capability is the
local assistant. Master prompt rules drive every decision in this
slice: AI reasoning never leaves the hub (ADR-001), and user knowledge
is never silently dropped (archive-not-delete).

**What landed:**

* **AI infrastructure (`infrastructure/ai/`)** — `AIProvider` Protocol
  (ADR-010), `OllamaProvider` against `OLLAMA_BASE_URL` via httpx with
  retry-on-`AIUnavailableError`-only and bounded exponential back-off,
  `FakeAIProvider` (in-memory test double), `NullAIProvider`
  (structural no-op used when `AI_DISABLED=true`), `AIHealthCache`
  (TTL snap, 30 s default), and `ai_types.py` defining the typed
  surface (`ChatRequest`, `ChatResponse`, `ChatStreamChunk`,
  `AIHealthStatus`, `ModelInfo`) plus the `AIError` hierarchy
  (`AIUnavailableError`, `AITimeoutError`, `AIInvalidResponseError`,
  `AIConfigError`).
* **Application AI services (`application/ai/`)** — `AIService`
  orchestrator (chat + stream_chat, crash-safe streaming with
  per-chunk partial-response assembly), `AISettingsService`
  (per-profile model + temperature + max_tokens),
  `ConversationService` (conversations + messages),
  `ContextBuilder` (proportional token budget: memory 800,
  history 3000, system + user + assistant tail; oldest-history
  truncation on overflow), `MemoryService` (top-K recall with
  recency-weighted scoring `importance × 1 / (days + 1)`, ISO timestamp
  coercion at the filter boundary, archive-not-delete via
  `is_archived=False AND deleted_at IS NULL`),
  `SummaryService` (cache-first on-demand rollups keyed on
  `(profile_id, period_type, period_start)`),
  `prompts.py` (system / summary prompts, budget constants), and the
  Pydantic `ai_dto.py` for route payload validation.
* **AI routes (`presentation/api/v1/ai.py`)** — `POST /ai/chat` with
  `stream=true|false` toggle, NDJSON streaming transport
  (`application/x-ndjson`) for the streaming path, terminal
  `done=true response=...` frame carrying the full response, errors
  encoded as `done=true error=...` with stable codes. Plus the
  conversations, memory, summaries, health, models endpoints — all
  inside the standard envelope, all behind
  `get_current_principal`.
* **Container integration (`di/container.py`)** — `ai_provider`,
  `ai_health_cache`, `ai_service`, `conversation_service`,
  `memory_service`, `summary_service`, `ai_settings_service`,
  `context_builder` lazy singletons. `AIProvider` is imported at
  runtime (Protocol-only, zero cost) and `cast(AIProvider, ...)`
  reads normally; the previous `cast("AIProvider", ...)` forward-ref
  was the symptom of a runtime NameError after TypeScript-style
  `TYPE_CHECKING`-only imports.
* **Phase 3 alembic migration
  (`alembic/versions/20260728_ai_memory_phase3.py`,
  revision `b5d3a7c12eff`, down_revision `de159bc1f854`)** — adds
  `aisummary` table, `is_archived` boolean on `ai_memory` (NOT NULL,
  default FALSE), `prompt_tokens` / `completion_tokens` on
  `ai_messages`. Server-side defaults match ORM defaults so dev
  `create_all` and prod migration produce identical column shapes.
* **Schema fixes surfaced by integration tests** — `AISummary`
  re-exported from `infrastructure.database.models`, registered in
  `models_registry.TABLE_MODELS["aisummary"]`, and
  `AIMemory.is_archived` made a column on the live ORM (was missing,
  blocking `column_to_dict` projection in the integration test path).
  `MemoryService._parse_iso` upgraded to `str | datetime` and to
  guarantee tz-aware output so dt subtraction from
  `datetime.now(UTC)` cannot raise.
* **ADRs** — **ADR-010** (AI Provider Protocol), **ADR-011** (Memory
  Engine: archive-not-delete via `is_archived`, summary cache-first),
  **ADR-012** (Streaming Response Contract: NDJSON with stable codes
  on error). The ADR-012 wording is reconciled with the live Protocol:
  `stream_chat` is declared `def stream_chat(...) -> AsyncIterator[ChatStreamChunk]:`
  (an async-generator function, NOT `async def`) so mypy is satisfied
  structurally while the runtime async-iteration stays straightforward.
* **Tests** — 17 new Phase 3 unit tests in
  `tests/unit/test_ai_phase3.py` (no regressions on the 57-test Phase
  1+2 baseline) plus 14 new integration tests in
  `tests/integration/test_ai_routes.py` exercising the full FastAPI
  app with a `FakeAIProvider` injection at `Container._ai_provider`.
* **Docs** — `AI.md`, `API.md`, `Architecture.md`, `Security.md`,
  `Testing.md`, `Development_Log.md` (this entry).

**Validation:**

* `ruff format --check .` — clean (85 files already formatted).
* `ruff check .` — All checks passed.
* `mypy --strict src` — Success: no issues found in 67 source files.
* `pytest -q` — **88 passed**, no failures.
* `pytest tests/integration/test_alembic.py` — `upgrade head` and
  `downgrade base` round-trip cleanly against a fresh SQLite DB.
* AI integration test boots the full FastAPI app and exercises ten
  routes (chat non-streaming + streaming, conversations list/get,
  memory create/list/archive, summaries generate with cache hit,
  health, models) — all 14 integration assertions pass.

**Phase 4 follow-ups (recorded, not implemented):**

* Live Ollama httpx-recorded integration test (today the retry
  invariant is unit-tested; a recorded contract test against a real
  `/api/chat` payload would harden the contract).
* `_STREAMING_ERROR_CODE_MAP.get(type(_last_exc_orovi()), "ai_error")`
  in the streaming route always resolves to `"ai_error"` because the
  orovi returns `RuntimeError`. ADR-012's stable-code contract is
  silently violated on the streaming failure path; the fix is a
  one-line change (use the caught exception's type). Hardening pass.
* `bool(row.get(...) or False)` idiom should normalize across all
  serializers for consistency.
* Background scheduler integration so daily summaries generate at
  `AISettings.morning_plan_time` automatically (the on-demand route is
  wired today; the scheduler is a follow-up).
* Embeddings-backed semantic memory search (deferred from ADR-011).

---

## 2026-07-27 — Phase 2, Slice 1: Storage Layer Segregation (ADR-009 paydown)

**Slice:** Storage Layer Segregation. Pays down the dual-role debt
acknowledged by ADR-008 so the Sync Engine can route cache writes
through a dedicated surface without leaking into application code.

**Why now:** ADR-002 establishes Supabase as the source of truth, ADR-003
makes SQLite the local cache/queue, and ADR-004 grounds everything in a
repository pattern. ADR-008 made the debt explicit; the Sync Engine
that lands in Slices 2-5 needs the cache surface to be distinctly
typed so application code cannot accidentally mutate cache rows
row-by-row. Splitting the storage layer first means every Sync Engine
slice after this one rests on the boundary, not on convention.

**What landed:**

* ``hub/src/orovi/infrastructure/storage/_models_registry.py`` —
  table-name → ORM-class registry, single source of truth shared by
  primary and cache adapters. Evolved the schema in exactly one place.
* ``hub/src/orovi/infrastructure/storage/cache_store.py`` —
  ``CacheStore`` ``typing.Protocol`` with the narrowed, bulk-only
  surface (``list`` / ``get`` / ``bulk_upsert`` / ``bulk_delete`` /
  ``truncate``). Single-row ``insert`` / ``update`` / ``delete`` are
  intentionally absent so ``mypy strict`` rejects any application code
  that would mutate cache rows one at a time.
* ``hub/src/orovi/infrastructure/storage/local_cache_store.py`` —
  SQLite-backed implementation. Bulk semantically: ``bulk_upsert``
  forces ``sync_status='synced'`` (cache is authoritative until a
  change lands upstream), ``bulk_delete`` stamps ``deleted_at`` and
  flips ``sync_status`` to ``'pending'``. ``truncate`` wipes the
  table wholesale for full cache rebuilds.
* ``hub/src/orovi/infrastructure/storage/local_table_store.py`` —
  refactored to consume ``_models_registry``; behaviour and Phase 1
  import paths unchanged.
* ``hub/src/orovi/infrastructure/storage/__init__.py`` — public
  exports now include ``CacheStore`` and ``LocalCacheStore`` so
  contributors reach the boundary through the package surface.
* ``hub/src/orovi/di/container.py`` — new ``Container.cache_store``
  attribute, present only when ``settings.primary_storage ==
  "supabase"``, ``None`` in dev/test.
* **ADR-009** appended to ``docs/Decisions.md`` with full problem /
  alternatives / decision / reasoning / tradeoff bullets. Supersedes
  the acknowledged-debt language in ADR-008 for new code (ADR-008 is
  retained for historical accuracy).
* ``docs/Database.md`` "Local Cache Rules" updated to advertise the
  two-surface boundary as resolved.
* ``docs/Architecture.md`` storage adapters bullet rewritten to
  mention both ``TableStore`` (primary) and ``CacheStore`` (cache).
* ``tests/unit/test_storage_split.py`` — five tests: protocol
  surface (declarative + structural), container wiring per mode,
  AST contract walker over ``hub/src/orovi/application/`` that
  fails the test if any application module references
  ``cache_store``, and async smoke tests for ``bulk_upsert`` /
  ``bulk_delete`` / ``truncate`` / ``list``.

**Validation:**

* ``ruff format --check .`` — clean.
* ``ruff check .`` — clean.
* ``mypy --strict src`` — clean.
* ``pytest -v`` — 48 passed (was 43 before Slice 1).
* ``Container.primary_store``, ``Container.cache_store`` resolvable
  per the AST contract test even if mypy is configured less strictly.

**Slice 2 follow-up** (Outbox Processor) inherits a clean foundation:
every application service already targets ``Container.primary_store``,
the cache surface exists and is documented, and the boundary is
locked in CI.

---

## 2026-07-27 — Phase 1 Close-Out

**Slice:** Foundation close-out before AI work begins. No AI endpoints
landed in this slice.

**Why:** Phase 1 was 90% complete but three foundational gaps remained:
(A) no schema migration system, (B) device tokens issued but never
verified for endpoint access, (C) error responses were not uniform with
success responses. Each gap creates client-side tech debt the moment a
tablet/iPhone calls the hub.

**What landed:**

* **Alembic** (`hub/alembic.ini`, `hub/alembic/env.py`, `hub/alembic/script.py.mako`),
  with the autogenerated initial migration (`hub/alembic/versions/20260727_1933_initial_schema.py`)
  producing **34 Orovi tables + `alembic_version`**. SQLite-friendly
  batch mode enabled via `render_as_batch=True` so `ALTER TABLE` ops evolve
  cleanly. Migrations are the authoritative schema path in production;
  `Database.create_tables()` remains as a fast dev/test convenience.
* **`.env.example`** rewritten to mirror every field in `Settings`
  (previously missing `SUPABASE_JWT_AUDIENCE`, `HUB_JWT_SECRET`,
  `PRIMARY_STORAGE`, `OROVI_ENV`, `LOG_LEVEL`).
* **Standard API response/error envelope** (`orovi.presentation.api.responses`)
  with FastAPI exception handlers that convert every `HTTPException`,
  `RequestValidationError`, and unexpected exception into the
  `{"error": {"code", "message", "details"}}` shape documented in
  `docs/API.md`. Success responses are wrapped via the `ok()` helper.
* **Principal abstraction** (`orovi.application.security.principal`)
  — a frozen dataclass with `kind ∈ {"user", "device"}`. `decode_any_token`
  tries the Supabase JWT verifier first and falls back to the hub device
  verifier; both paths must succeed or `TokenError` is raised.
* **Full device-token authentication flow**:
  * `HubTokenManager.create()` now accepts device metadata
    (`device_name`, `device_platform`, `household_id`) and stamps it
    into the JWT payload so the Principal decoder can populate those
    fields without a DB round-trip on every request.
  * `AuthService.register_device()` reads `household_id` from the
    profile and passes it through.
  * `dependencies.py` exposes both `get_current_user` (Supabase-only,
    legacy-compatible) and `get_current_principal` (either token).
  * `/api/v1/auth/me` accepts either token and returns a Principal-shaped
    payload in the standard envelope. `/api/v1/auth/device-register`
    returns a hub_token from any valid Supabase JWT.
* **Tests** (12 new): `tests/unit/test_principal.py`,
  `tests/unit/test_tokens.py`, `tests/unit/test_responses.py`,
  `tests/unit/test_local_table_store.py`,
  `tests/integration/test_whoami.py`,
  `tests/integration/test_alembic.py`.
* **Docs**: new `Development_Log.md` (this file), `Security.md`,
  `Testing.md`. Updates to `Architecture.md`, `API.md`, `Setup.md`,
  `Database.md`, `Decisions.md` (ADRs 006/007/008).
* **Lint hygiene**: 3 pre-existing `E402` import-order errors in
  `local_table_store.py` were fixed as part of this commit.

**Validation:**
* `ruff format --check .` — clean.
* `ruff check .` — clean.
* `mypy src` (strict) — clean.
* `pytest` — **17 passed**, including the new Alembic upgrade/downgrade
  round-trip and the full device-login flow.

**Follow-ups deferred (recorded as tech debt, not implemented):**

* SQLite dual-role as cache + primary store (master prompt says SQLite
  is *only* cache/queue/temp). ADR-008 acknowledges; resolution lands
  with the Sync engine (Phase 2).
* Domain entities / interfaces / per-table repositories — not needed
  for the close-out; land when logic justifies aggregate roots.
* Background jobs / event system / scheduler abstraction — land with
  Phase 2 (sync) and Phase 3 (AI) respectively.

---

## 2026-07-27 — Phase 1 (initial) landing

**Slice:** Linux Hub Core. FastAPI app, JWT verification, Supabase + SQLite
TableStore, task CRUD, health endpoint, integration tests.

**What landed:** (see [`docs/Architecture.md`](Architecture.md))
* `pyproject.toml` with FastAPI / SQLAlchemy / Pydantic / structlog / ruff / mypy strict.
* SQLAlchemy ORM for all 32 Phase 0 tables (now 34 with `focus_blocklists`).
* `TableStore` interface with `LocalTableStore` (SQLite) and `SupabaseTableStore`
  (PostgREST) implementations.
* JWT stack: Supabase verifier + Hub device token manager.
* FastAPI app: `/health`, `/api/v1/auth/me`, `/api/v1/auth/device-register`,
  `/api/v1/tasks/` (CRUD).
* CI workflow, Dockerfile, docker-compose, systemd unit.
* 11 ADRs and 9 docs authored.
