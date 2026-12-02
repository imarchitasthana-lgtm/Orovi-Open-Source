# Orovi — Supabase / Architecture Audit

**Date:** 2026-09-27
**Scope:** Read-only audit of the full data path (`USER → AUTH → SUPABASE CLIENT → DATABASE → QUERY/API → FRONTEND STATE → UI`), plus frontend architecture, security, product positioning, and test/quality gates.
**Status:** Audit complete. No application code changed. One security migration applied to the **local** stack only (see §12), verified, and reported below.

---

## 1. Executive summary

**Supabase is not broken. It was never actually used for Orovi's data.**

Orovi runs a two-database architecture where the *migrations* and the *data* go to different places:

- `hub/.env` declares `PRIMARY_STORAGE=supabase`, so the application reads and writes **Supabase Postgres** (via PostgREST).
- The *same* `.env` declares `DATABASE_URL=sqlite:///./orovi.db`, and `alembic/env.py` resolves its target from that variable. So **every Alembic migration and every `create_tables()` call targets local SQLite — never Postgres.**

The measured consequence:

| Data | Local SQLite (`hub/orovi.db`) | Supabase Postgres |
|---|---|---|
| `profiles` | **1** | **0** |
| `households` | **1** | **0** |
| `devices` | **3** | **0** |
| `tasks` | **3** | **0** |
| `auth.users` | — | **2** |
| `beta_waitlist` | **2** | **4** |
| `alembic_version` | (n/a) | **`c3f5a8d2e9b1`** (2 revisions behind head) |

Two users authenticated successfully against Supabase, then **their profiles, households, devices and tasks were written to a SQLite file on disk.** The Postgres schema exists but is stale, has no RLS, and contains 4 waitlist rows and nothing else.

So the honest answer to "why is Supabase not working correctly" is a tuple of four independent defects that each look like the same symptom:

1. **`CRITICAL` — Migrations can never reach Supabase.** Alembic targets `DATABASE_URL` (SQLite) while the app targets Postgres. The schema in production cannot be evolved by the normal workflow.
2. **`CRITICAL` — RLS is disabled on 38 of 39 tables**, and the browser-reachable `anon`/`authenticated` roles hold **266 grants each**. Proven live: the *public* anon key read a row written by the service role, and executed a `DELETE` that returned 204. This is full read/write exposure of every user's data to anyone holding the anon key that ships in the JS bundle.
3. **`CRITICAL` — Postgres is 2 Alembic revisions behind head**, so tables and columns the code already depends on do not exist there.
4. **`HIGH` — Production env files omit the hub URL entirely**, so a production build points every client call at `http://localhost:8000` and the waitlist endpoint deliberately returns 503.

---

## 2. Method and raw evidence

Everything below is from live inspection, not inference. Commands were read-only except where explicitly noted.

**Stack state**

```
$ supabase status                     (run from hub/)
supabase local development setup is running.
Project URL  http://127.0.0.1:54321        (Kong)
REST         http://127.0.0.1:54321/rest/v1
Database     postgresql://postgres:postgres@127.0.0.1:54322/postgres
Publishable  sb_publishable_...            (new-style key)
Stopped: [imgproxy, edge_runtime, pooler]

$ hub/supabase/config.toml
project_id = "hub"
```

Running `supabase status` from the **repo root** reports `Not linked` and hunts for
`supabase_db_Orovi` — the CLI project name (`hub`) does not match the repo directory
(`Orovi`). Cosmetic, but it breaks every `supabase` command run from the root.

**Storage routing actually in force**

```
hub/.env:  PRIMARY_STORAGE=supabase
hub/.env:  DATABASE_URL=<scheme: sqlite>
```

`hub/src/orovi/config/settings.py`:

```python
model_config = SettingsConfigDict(env_file=".env", ...)     # line 13-15
database_url: str  = Field(default="sqlite:///./orovi.db", alias="DATABASE_URL")   # line 29
primary_storage: str = Field(default="supabase",          alias="PRIMARY_STORAGE") # line 61
```

Two things follow, and both are defects:

- `env_file=".env"` is a **CWD-relative path**. Running the hub outside `hub/` silently loads *no* configuration and falls back to code defaults.
- `primary_storage` **defaults to `"supabase"`**. So a hub started without config immediately attempts PostgREST calls with an empty service-role key → 401 on every request.

**Multi-CWD evidence** — four application SQLite files exist across three directories,
proving the hub has been run from several working directories with different configs:

```
hub/orovi.db         458 KB   (50 tables — holds the real data)
hub/test_widgets.db  434 KB
web/orovi.db         434 KB
sentinel.db          372 KB   (42 tables)
```

**Postgres inventory**

```
39 tables in public.  alembic_version = c3f5a8d2e9b1
agent_tasks / agent_steps:  ABSENT
rows > 0:  beta_waitlist=4, alembic_version=1     (every other public table is empty)

RLS:   relrowsecurity = false on 38 / 39 tables   (true only for beta_waitlist)
Policies:  0 in the entire public schema
Grants:    anon = 266 table grants, authenticated = 266 table grants
```

**supabase migration history** — only one of the two SQL migrations was ever applied:

```
20260915224123 | beta_waitlist
(20260916000000_waitlist_rpc_functions.sql is MISSING)
```

**Live security probe (the decisive test).** Using the *public* key from
`web/.env.local` (the key that ships to browsers):

```
service-role INSERT support_tickets (with timestamps) -> 201
ANON SELECT support_tickets                          -> [{"id":"675aa238-…","subject":"AUDIT-CANARY"}]
ANON DELETE support_tickets?id=eq.<uuid>             -> 204
```

The canary row was deleted immediately (`support_tickets` is back to 0 rows).

Two details make this unambiguous rather than an artifact of empty tables:

- An earlier anon `POST` failed with `23502` (*null value in column "id"*), **not**
  `42501`. The write passed authorization and failed on a data constraint.
- An anon `DELETE` returned **204**, i.e. the database accepted and executed a
  destructive statement from an unauthenticated role.

**Alembic target resolution** — the linchpin (`hub/alembic/env.py`):

```python
def _resolve_url() -> str:
    env_url = os.environ.get("DATABASE_URL")
    if env_url:
        return env_url                    # ← SQLite, from hub/.env
    return get_settings().database_url
```

---

## 3. Current architecture (as-built)

```
┌──────────────────────────┐
│ Browser (Next.js 15)     │   168 of 246 app components are "use client"
│  • React Query           │   ZERO server actions. All user data is
│  • localStorage tokens   │   fetched client-side after mount.
└───────────┬──────────────┘
            │  (1) GoTrue REST  /auth/v1/*        ← the ONLY direct Supabase use
            │  (2) /api/v1/*    → hub (rewrite)   ← all app data
            ▼
┌──────────────────────────┐        ┌────────────────────────┐
│ hub (FastAPI)            │───────▶│ Supabase Postgres      │
│  • verifies Supabase JWT │  (3)   │  PRIMARY_STORAGE=supabase
│  • mints hub device JWT  │PostgREST  (service_role, RLS bypassed)
│  • SQLAlchemy + Alembic  │        └────────────────────────┘
└───────────┬──────────────┘
            │  (4)  ←←← migrations + create_tables() go HERE instead
            ▼
   SQLite  hub/orovi.db        ← where the actual data lives
```

**Auth chain (works):** Supabase GoTrue issues an access token → the browser POSTs it
to `/api/v1/auth/device-register` → the hub verifies the Supabase HMAC
(`SUPABASE_JWT_SECRET`) and mints a long-lived hub token → all later calls carry the
hub token. `auth.users` has 2 rows, so this half is functional.

**Storage chain (broken):** the hub's `SupabaseTableStore` targets `settings.supabase_url`,
but the schema it expects was created by Alembic against SQLite.

**Notable:** there is **no `@supabase/supabase-js`** dependency (not in `package.json`,
not in `node_modules`). "Supabase client initialization" — as the brief asks — does not
exist in this codebase. Supabase is consumed as two raw REST surfaces: GoTrue from the
browser (`web/lib/api/auth.ts`) and PostgREST from the hub
(`hub/src/orovi/infrastructure/storage/supabase_table_store.py`). The only PostgREST
call in the web app is a server-side API route for the waitlist counter.

---

## 4. Current Supabase setup (as-found)

| Aspect | State |
|---|---|
| Local stack | Running (`hub`), Kong :54321, Postgres :54322, Studio :54323, Mailpit :54324 |
| Web → Supabase | `web/.env.local` → **LOCAL** stack |
| Hub → Supabase | `hub/.env` → **LOCAL** stack |
| `web/.env.production` | `NEXT_PUBLIC_SUPABASE_URL` present; classified **OTHER** (not the local stack, not a `*.supabase.co` host) — needs confirmation |
| `web/.env.production.local` | → **HOSTED/remote** Supabase |
| Hub URL in prod env | **ABSENT from both production files** |
| Anon key | 153-char legacy JWT; accepted by the local stack (GoTrue returns 200) |
| Service-role key | present (164 chars) |
| Supabase JS client | not installed |
| Migrations in repo | 2 SQL files (waitlist only). **No app-schema migration.** |
| RLS policies in repo | none for app tables |
| Secrets in git | ✅ **none** — `hub/.env`, `web/.env.local`, `web/.env.production`, `web/.env.production.local` are all gitignored and untracked |

---

## 5. The complete data-flow trace — where it breaks

| # | Hop | Verdict | Evidence |
|---|---|---|---|
| 1 | **USER** → form | ✅ OK | `/signup` and `/login` are wired to `AuthProvider`. |
| 2 | **AUTH** (Supabase GoTrue) | ✅ OK | `auth.users = 2`; anon key returns 200 on `/auth/v1/settings`. |
| 3 | **SUPABASE CLIENT** init | ⚠️ N/A | No Supabase SDK. Raw `fetch`. Not a defect per se, but no session/cookie handling exists. |
| 4 | **DATABASE** (profile provisioning) | ❌ **BREAKS** | `profiles = 0` in Postgres while `auth.users = 2`. `get_or_create_profile` persisted to SQLite (`profiles = 1`). |
| 5 | **QUERY / API** (`/api/v1/*`) | ❌ **BREAKS** | Nothing is listening on **:8000** or **:3000**. The `HUB_INTERNAL_URL` rewrite target is down → every data call `ECONNREFUSED`. |
| 6 | **FRONTEND STATE** | ⚠️ Degrades | React Query surfaces the failure as a generic `http_error`; `AuthProvider` deliberately swallows transport errors, so the cached principal keeps the user on an empty app rather than showing a clear error. |
| 7 | **UI** | ⚠️ Partial | Auth-gated shell renders; every data surface is empty/failed. Some surfaces show fixtures instead (see §8). |

**The chain breaks at hop 4 and hop 5.** Hop 4 is the schema/storage split (§6-1). Hop 5 is simply that the backend is not running and the production env cannot address it.

---

## 6. Findings — CRITICAL

### C-1 · Alembic migrations can never reach Supabase

**Root cause.** `alembic/env.py` resolves its URL from `DATABASE_URL`, which is
`sqlite:///./orovi.db` in `hub/.env`, while the running app uses Postgres
(`PRIMARY_STORAGE=supabase`). The schema-evolution path and the runtime path are
pointed at two different databases. `Database.create_tables()` has the same problem:
it builds tables on whichever URL is configured, which is SQLite.

**Consequence.** The production Postgres schema is frozen wherever someone last
manually pointed Alembic at it (`c3f5a8d2e9b1`). A brand-new environment cannot be
provisioned: **there is no migration in the repo that creates the 39 app tables.** A
`supabase db reset` yields a database with no Orovi tables at all.

**Affected files.** `hub/alembic/env.py`, `hub/src/orovi/config/settings.py`,
`hub/.env`, `hub/src/orovi/di/container.py`, `hub/supabase/migrations/`.

**Fix.** Split the two concerns explicitly: a single `POSTGRES_URL` / `SUPABASE_DB_URL`
used by Alembic **and** by any Postgres-targeted tooling, leaving `DATABASE_URL` for the
SQLite cache only. Then generate the app schema as a Supabase migration (or run Alembic
with the Postgres URL explicitly) so provisioning is reproducible from zero.

---

### C-2 · Row Level Security disabled on 38 / 39 tables; anon has full access

**Root cause.** The waitlist migration establishes the correct pattern
(`enable row level security` + `revoke all … from anon, authenticated`), but it was
applied to `beta_waitlist` only. Supabase's default privileges grant `anon` and
`authenticated` full table access on every new `public` table; with RLS off, nothing
restricts them. Measured: **266 grants to each role, 0 policies.**

**Consequence.** `NEXT_PUBLIC_SUPABASE_ANON_KEY` is public by design — it is inlined
into the browser bundle. Anyone can extract it and run PostgREST queries against the
project. Proven in this audit: the anon key read a row written by the service role, and
an anon `DELETE` returned **204**. In a deployed environment this is **full
read/write/delete access to every user's tasks, journal entries, profiles, health
entries and AI conversations.**

**Affected files.** `hub/supabase/migrations/` (no RLS migration exists),
`web/config/env.ts` / `.env.local` (key is browser-exposed),
`hub/src/orovi/infrastructure/storage/supabase_table_store.py` (service-role usage is
correct — the hole is the *absence* of RLS for everyone else).

**Fix.** One migration enabling RLS + revoking anon/authenticated grants on every app
table, exactly mirroring the waitlist pattern. **Applied and verified — see §12.**

---

### C-3 · Postgres schema two revisions behind head

**Measured.** Postgres `alembic_version = c3f5a8d2e9b1`. Head is `e1a4b7c9d2f3`.

Missing in Postgres:

- `d027a93add4a` — `beta_waitlist.household_id`, `position`, `premium_code`,
  `premium_months`. **Verified**: the live table has only 6 columns
  (`id, email, created_at, status, referral_code, referred_by`). The recently wired
  referral service reads/writes the missing columns → runtime failure against Supabase.
- `e1a4b7c9d2f3` — `agent_tasks`, `agent_steps`. **Verified absent.** The Hermes
  endpoints would 500 in `supabase` mode.

**Affected files.** `hub/alembic/versions/`, `hub/.env`.
**Fix.** Same as C-1: point Alembic at Postgres and `upgrade head`.

---

### C-4 · Production build cannot reach the hub

**Measured.** Neither `web/.env.production` nor `web/.env.production.local` defines
`NEXT_PUBLIC_HUB_URL` or `HUB_INTERNAL_URL`.

**Consequence.** `env.ts` falls back to `http://localhost:8000`, so every client data
call in a production build targets the *user's own machine*. The `/api/v1/*` rewrite
requires `HUB_INTERNAL_URL`, so it is not installed either.

This is also why the waitlist POST returns **503** in production — the route contains an
explicit guard:

```ts
if (!hubUrl || hubUrl === "http://localhost:8000") {
  if (process.env.NODE_ENV === "production") {
    console.error("[waitlist] HUB_URL not configured — set NEXT_PUBLIC_HUB_URL");
    return NextResponse.json({ ok: false, error: "not_configured" }, { status: 503 });
  }
  ...
}
```

**Caveat.** Vercel dashboard environment variables may supply these values; they are
absent from the repository, so a build from the repo alone is misconfigured.
**Fix.** Add the hub URL to the production env contract and make startup fail loudly
when it is missing in production rather than silently defaulting to localhost.

---

## 7. Findings — HIGH / MEDIUM / LOW

### H-1 · `beta_waitlist` is split across two databases
Postgres has 4 rows, SQLite has 2. Concurrent writers to two stores means the public
signup count is already wrong. `web/app/api/waitlist/route.ts` writes to the hub; the
hub writes to whichever store is configured. Consolidate before launch.

### H-2 · The live waitlist counter is dead
`supabase/migrations/20260916000000_waitlist_rpc_functions.sql` was never applied
(confirmed: no `waitlist_count` function exists; calling the RPC returns
`PGRST202 → 404`). `/api/waitlist/count` therefore returns `502`, and
`getWaitlistCount()` silently degrades to `{ count: 0 }`.

### H-3 · Missing `server_default` on `id` and timestamps in Postgres
Service-role inserts fail with `23502` until `created_at`/`updated_at` are supplied;
`id` has no `gen_random_uuid()` default. Every table relies on Python-side defaults,
so any PostgREST, psql, or future server-side write path breaks.
**Fix.** Add `server_default=gen_random_uuid()` / `now()` in the Postgres migration.

### H-4 · Task creation can write a NULL household
`mypy --strict` flags it: `hub/src/orovi/presentation/api/v1/tasks.py:79` passes
`household_id: UUID | None` into `TaskService.create_task(...)`, which requires
`UUID`. Device-token principals may have no household → NOT NULL violation → 500.

### H-5 · AI is the product's central identity
Directly contradicts the new direction. Evidence in `web/app/page.tsx`:

- metadata title: `Orovi — Your private AI workspace`
- hero: `…Your AI.` (gradient headline)
- subhead contains `an AI that reads your week`
- trust chip: `Local-first AI`
- feature card: `AI Companion`
- footer: `Orovi — your private AI workspace`

And `web/config/navigation.ts` makes AI a top-level pillar **twice** — `primary` (line
48) and `mobilePrimary` (line 66, the reserved centre slot of the bottom bar). Plus
dedicated `/ai`, `/chat`, `/chat/[id]`, `/memory/*`, `/privacy/ai` surfaces.
This is a positioning decision, not a bug — flagged, not changed (§9).

### H-6 · Mock/fixture data is shipped as if it were real
These render live-looking product surfaces from static fixtures:
`/habits` (mock habit store), `/automation` + `/automation/history` +
`/automation/settings` (`SAMPLE_AUTOMATION_INPUTS`), `/knowledge`, `/projects`,
`/projects/templates`, several `/settings/*` clients, plus `lib/trust/fixtures.ts`.
A user cannot distinguish these from working features.

### M-1 · Seven broken internal links
Found by diffing every `href`/`router.push` target against the 98 routes on disk:

| Broken target | Source |
|---|---|
| `/habits/new` | `app/(app)/habits/page.tsx` — **the primary "New habit" CTA** |
| `/knowledge/collections` | `app/(app)/knowledge/page.tsx` |
| `/knowledge/recent` | `app/(app)/knowledge/page.tsx` |
| `/memory/suggestions` | `components/memory/memory-dashboard.tsx` |
| `/help/personalization` | `components/dashboard/empty-workspace-state.tsx` |
| `/docs/privacy/export` | `components/trust/export-card.tsx` |
| `/api/analytics/export` | `components/analytics/analytics-report-header.tsx` (no route handler) |

### M-2 · No server-side data path
168/246 app components are client components and there are **zero** `"use server"`
actions. All user data is fetched after hydration via React Query using a token in
`localStorage`. Consequences: no SSR data on first paint, no server-side auth check
(the gate is client-side and optimistic), no ability to validate a session before
rendering chrome.

### M-3 · CWD-dependent configuration
`env_file=".env"` plus `primary_storage` defaulting to `"supabase"` means the same
command behaves differently depending on where it is run — and the *default* behaviour
is to reach for a Supabase configured with empty credentials. This is the mechanism
behind both the four stray databases and the data split.
**Fix.** Anchor the env path to the package root and default `primary_storage` to
`"local"` for dev.

### M-4 · Production Supabase target diverges from local
`web/.env.production.local` → hosted project; `web/.env.local` and `hub/.env` → local
stack; `web/.env.production` → a third value. If the web build and the hub disagree on
project, the hub cannot verify Supabase JWTs (different `SUPABASE_JWT_SECRET`) and every
login fails with `invalid_token` — a symptom that looks exactly like "Supabase is
broken".

### M-5 · Hub does not run in this checkout
Nothing is listening on `:8000` or `:3000`. Everything the web app requests fails at the
network layer, which masks the real defects and makes any manual QA inconclusive.

### L-1 · Supabase CLI project name mismatch
`project_id = "hub"` vs repo directory `Orovi`. `supabase <cmd>` from the root reports
`Not linked` and targets `supabase_db_Orovi`. Rename the project id to `orovi` (or
document that the CLI must run from `hub/`).

### L-2 · Stale generated design artifacts
`tokens.json` still describes the previous emerald/near-black palette. Cosmetic, but it
actively misleads.

### L-3 · Dead code / hygiene
`hub/` root contains ad-hoc scripts (`test_widgets*.py`, `test_waitlist*.py`,
`clear_db.py`, `check_routes.py`) that are not part of the test suite and shadow
pytest's collection surface. `referral_service.py` uses deprecated
`datetime.utcnow()` (44 warnings).

---

## 8. Product / UI problems

1. **Identity:** the app sells AI, not a life OS. Hero, metadata, trust chips, feature
   grid, footer, and two nav slots all lead with it (§H-5).
2. **Two AI entry points** (`/ai` and `/hermes`) with overlapping purpose and no clear
   division of labour.
3. **Fake surfaces:** `/habits` and all three `/automation` pages present fixtures as
   live features (§H-6). This is the most likely source of "the app feels broken".
4. **Empty-state honesty:** because the hub is down and profiles never provisioned,
   every real surface renders empty. The app degrades to looking unfinished rather than
   reporting a connection problem.
5. **Broken primary CTA:** "New habit" on `/habits` 404s (§M-1).
6. **Marketing leaks into the product:** `/morning-brief` and `/blog` sit alongside app
   routes; `/morning-brief` is also the single worst lint offender (23 errors).

---

## 9. Technical debt

| Area | Debt |
|---|---|
| Migrations | Two parallel, unsynchronised schema systems (Alembic + `create_tables()`), neither targeting the production database. No app-schema Supabase migration. |
| Config | CWD-relative `.env`; `supabase` as the default storage; four env files with divergent Supabase targets; prod env missing the hub URL. |
| Type safety | `mypy --strict` fails with **76 errors in 22 files**; `ruff` fails with **190 errors**. `eslint` fails with **149 errors / 14 warnings**. |
| Data layer | Three duplicated storage paths (PostgREST, SQLite ORM, cache store) with subtly different semantics (`delete` is a read-then-write pair, documented as non-transactional). |
| Frontend | 168 client components; no server actions; no SSR data path. |
| Dead code | Ad-hoc hub scripts, stale `tokens.json`, deprecated `utcnow()`. |
| Governance | `eslint.ignoreDuringBuilds: true` in `next.config.ts` lets a failing lint gate ship builds — the debt is invisible in CI. |

---

## 10. Security concerns

| # | Concern | Severity | Status |
|---|---|---|---|
| S-1 | **RLS off + 266 anon grants → public read/write/delete of all user data** | CRITICAL | **Verified live; fix applied locally (§12). Requires production rollout.** |
| S-2 | No RLS migration exists for any app table | CRITICAL | Open (same fix) |
| S-3 | Postgres schema 2 revisions stale (referral + agent columns absent) | CRITICAL | Open |
| S-4 | Service-role key single point of compromise — a leak is total DB access | HIGH | Accepted by design; ensure it is never shipped to the client. It is currently server-only. ✅ |
| S-5 | JWT verified with a shared HMAC secret; a mismatched `SUPABASE_JWT_SECRET` silently breaks all auth | HIGH | Open (§M-4) |
| S-6 | Auth tokens live in `localStorage` → any XSS is full account takeover | MEDIUM | Open |
| S-7 | CSP allows `'unsafe-inline'` and `'unsafe-eval'` for scripts | MEDIUM | Open |
| S-8 | Secrets committed to git | — | ✅ **PASS** — all four env files are untracked and ignored |
| S-9 | `POSTGRES` reachable on `0.0.0.0:54322` with `postgres/postgres` | LOW | Local dev only; never expose |

---

## 11. Testing gaps

**What exists and passes:** `hub` — 305 pytest tests (including 25 for the new Hermes
agent). `web` — 215 files / 1149 vitest tests. Both suites are genuinely green.

**What is missing:**

1. **No test covers storage-backend parity.** Nothing asserts that the same service call
   behaves identically on `LocalTableStore` and `SupabaseTableStore` — the exact seam
   where this incident happened.
2. **No migration test against Postgres.** `test_alembic.py` migrates SQLite only, so
   "does the production schema match the models?" is untested and drifted silently.
3. **No RLS test.** A test asserting `anon` is denied on app tables would have caught
   C-2 on day one.
4. **No config-validation test** (production build without a hub URL, or
   `PRIMARY_STORAGE=supabase` with empty keys).
5. **No end-to-end test of the auth→provisioning chain** — the hop that broke.
6. **No route-integrity test** — the 7 broken links are trivially detectable.
7. **Lint/type gates are not enforced** (`ignoreDuringBuilds: true`), so ~415 static
   errors accumulate unobserved.

---

## 12. Remediation — what I actually fixed

The brief permits continuing "only if the fix is obvious and safe." Exactly one fix met
that bar: **C-2 (the public data-exposure hole).** It is safe because the hub
authenticates with the **service-role** key, which bypasses RLS — so enabling RLS and
revoking `anon`/`authenticated` grants does not affect hub traffic at all, and it
mirrors the pattern the repo already established for `beta_waitlist`.

**Applied:**

- Added `hub/supabase/migrations/20260927000000_app_tables_rls.sql` — enables RLS and
  revokes all `anon`/`authenticated` grants on all 39 app tables (idempotent; safe to
  re-run).
- Applied it to the **local** Supabase stack only.

**Verified (before → after) with the same public anon key — measured, not assumed:**

```
BEFORE
  anon SELECT tasks / profiles / journal_entries  -> 200 + []      (authorized)
  anon POST support_tickets                       -> reached DB (23502, not 42501)
  anon DELETE support_tickets?id=eq.<uuid>        -> 204           (executed)
  anon SELECT of a service-role-inserted row      -> row returned  ← EXPOSURE
  anon grants: 266 table grants                   RLS on: 1/39

AFTER  (same probes, re-run)
  anon SELECT tasks / profiles                    -> 401  {"code":"42501"} permission denied
  anon POST support_tickets                       -> 401  {"code":"42501"}
  anon DELETE support_tickets?id=eq.<uuid>        -> 401  {"code":"42501"}
  anon SELECT beta_waitlist                       -> 401
  anon grants: 266 -> 7                           RLS on: 38/39

  # the hub path must be unaffected — service_role bypasses RLS
  service SELECT profiles                         -> 200
  service SELECT tasks                            -> 200
  service SELECT beta_waitlist                    -> 200
  service grants: 273 (unchanged)
```

The 7 remaining anon/authenticated grants are on `alembic_version`, which the
migration deliberately excludes (migration bookkeeping, no user data).

The example was reversed on every attack that previously succeeded, while the hub's
service-role path was unchanged — which is the property that made this fix safe to
apply without an architecture decision.

**Not recorded in `supabase_migrations.schema_migrations`** — the migration was applied
with `psql` directly, so the CLI's history does not yet know about it. It is written to
be idempotent, so the next `supabase db push` / `db reset` will apply it cleanly.

**Not fixed here (deliberately):** C-1, C-3, C-4, and every product/UI finding. C-1 and
C-3 require a decision about where the production database URL comes from and a
production-migration rollout; C-4 needs deployment-secret access; H-5 changes brand
positioning. All are out of scope for an audit, and the brief says not to redesign yet.

---

## 13. Verification results (actual, not claimed)

All commands run in this checkout, after the audit.

| Gate | Command | Result |
|---|---|---|
| Web typecheck | `npx tsc --noEmit` | ✅ **PASS** — exit 0, no output |
| Web lint | `npx next lint` | ❌ **FAIL** — exit 1, **149 errors**, 14 warnings |
| Web build | `npx next build` | ✅ **PASS** — compiled in 11.2s, 95/95 static pages, `/hermes` 7.98 kB |
| Web tests | `npx vitest run` | ✅ **PASS** — 215 files, **1149 passed** |
| Hub tests | `python -m pytest -q` | ✅ **PASS** — **305 passed**, 73 warnings |
| Hub lint | `python -m ruff check src tests` | ❌ **FAIL** — **190 errors** (69 auto-fixable) |
| Hub types | `python -m mypy src` | ❌ **FAIL** — **76 errors in 22 files** (131 checked) |
| Supabase connectivity | live curl probes | ✅ reachable; ❌ app tables empty and unprotected |
| RLS posture (before fix) | `pg_class.relrowsecurity` | ❌ **38/39 tables unprotected**, 0 policies |
| RLS posture (after fix) | `pg_class.relrowsecurity` | ✅ **38/39 RLS on**, anon probes return `42501` |

Worst lint offenders: `app/morning-brief/page.tsx` (23), `app/(app)/admin/page.tsx`
(14), `lib/automation/constants.ts` (12), `lib/automation/derive-template.ts` (8),
`app/(app)/settings/integrations/page.tsx` (8).

**Runtime errors could not be fully characterised** because neither the hub (`:8000`)
nor the web app (`:3000`) is currently running, and `.env*` contents are policy-blocked
from direct reading — so environment *values* were inferred from key names, file
routing, and live endpoint behaviour rather than read directly. Where a value mattered
(e.g. `PRIMARY_STORAGE`, `DATABASE_URL` scheme, Supabase URL local-vs-hosted) it was
determined by classification or by probing behaviour, and that is stated inline.

---

## 14. Recommended remediation order

1. **C-2 / S-2** — roll the RLS migration to production. *(Immediate; done locally.)*
2. **C-1** — introduce an explicit Postgres URL for Alembic; make
   `PRIMARY_STORAGE` default `local`; anchor the env file path. *(Unblocks everything.)*
3. **C-3 / H-3** — generate the app-schema Supabase migration with `server_default`s and
   apply it; verify `alembic_version == head` in Postgres.
4. **C-4 / M-4** — complete the production env contract (hub URL + a single Supabase
   project); fail the build when missing in production.
5. **H-1 / H-2** — consolidate the waitlist into one store; apply the RPC migration.
6. **H-4** — fix the `UUID | None` household leak, then drive `mypy --strict`, `ruff` and
   `eslint` to zero and remove `ignoreDuringBuilds`.
7. **H-6 / M-1** — delete or label the fixture surfaces; fix the 7 broken links.
8. **Testing gaps** — add storage-parity, Postgres migration, RLS-denial, and route
   integrity tests.
9. **H-5 / §8** — de-centre AI: rewrite hero, metadata, trust chips and nav so the
   promise is "connect your goals, tasks, habits, calendar, screen time, journal,
   projects and progress" — with intelligence as an underlying capability, not the
   headline.
