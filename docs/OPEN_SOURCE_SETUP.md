# Open Source Setup Guide

**Reader:** developer cloning this public repository to run local signup and core workflows.

---

## Prerequisites

- [Python](https://www.python.org/downloads/) 3.12+
- [UV](https://docs.astral.sh/uv/) (Python package manager) — install per
  https://docs.astral.sh/uv/getting-started/install/
- [Node.js](https://nodejs.org/) 20+ (LTS) and [npm](https://www.npmjs.com/)
- [Docker](https://docs.docker.com/engine/install/) and the
  [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started)
  for browser signup and Supabase-backed storage
- A [Supabase project](https://supabase.com/) if you want Supabase-backed
  auth and storage (the signup flow requires a running Supabase CLI stack
  with Docker)

---

## 1. Quick-start: SQLite-only development (no Supabase, no Docker)

This is the fastest path to get the hub API running and to test core
workflows without a browser or Docker. Signup will use a local SQLite
database; there is **no browser-based auth**.

```bash
# 1. Clone and enter the repo
git clone <repo-url>
cd orovi-release

# 2. Install the hub (Python dependencies) with uv
uv sync --frozen --extra dev

# 3. Copy the env template and keep SQLite as primary storage
cp hub/.env.example hub/.env
# Verify PRIMARY_STORAGE=local (already the default)

# 4. Run database migrations (SQLite)
uv run alembic upgrade head

# 5. Start the hub API
uv run uvicorn orovi.main:app --reload
# Listening on http://127.0.0.1:8000

# 6. (Optional) Run the web dev server
cd web
npm ci
npm run dev
# Listening on http://localhost:3000
```

### What works

- `GET /api/v1/health` — hub health check
- All `/api/v1/*` endpoints against SQLite
- `uv run ruff check src tests` — lint
- `uv run mypy src` — type check
- `uv run pytest -q` — test suite (SQLite-backed)
- `uv export + pip-audit` — dependency audit

### Known limitations

- **No Supabase auth:** there is no browser-based signup / login. The
  `/api/v1/auth/*` routes are wired to Supabase GoTrue but will fall back
  to a local device-JWT flow if `SUPABASE_ANON_KEY` is absent. See
  "Full signup with Supabase" below.
- **No browser auth cookies or sessions.** The web app can connect to the
  hub API but cannot complete a full signup flow without Supabase.

---

## 2. Full signup with Supabase (browser auth, Docker required)

To run the complete signup flow, use the official Supabase CLI. The Compose file intentionally
does not try to run the CLI inside a container.

### 2.1. Start the Supabase CLI stack

```bash
cd hub
supabase start
```

This starts Postgres, Kong, GoTrue, Studio, and Mailpit using `hub/supabase/config.toml` and the
checked-in migrations. `supabase status` prints the local URLs and development keys.

After starting, verify the stack:

```bash
supabase status          # check health
supabase status --verbose # show keys/URLs
```

### 2.2. Capture Supabase credentials from the running stack

```bash
# From the hub directory, read the Supabase project credentials
# (the CLI prints them on start; if missed, retrieve them again):
supabase status
# -> Project URL: http://127.0.0.1:54321 (Kong gateway)
# -> REST API: http://127.0.0.1:54321/rest/v1
# -> Database: postgresql://postgres:postgres@127.0.0.1:54322/postgres

# The anon key, service-role key, and JWT secret are embedded in the
# docker-compose.yml (hub/.env.example and hub/docker-compose.yml).
# To view them explicitly:
supabase status --verbose
```

The printed values to capture are:

| Variable | Source | Example value |
|---|---|---|
| `SUPABASE_URL` | `supabase status` output | `http://127.0.0.1:54321` |
| `SUPABASE_ANON_KEY` | `supabase status` or `docker compose logs supabase` | `eyJhbGciOiJ...` (public) |
| `SUPABASE_SERVICE_ROLE_KEY` | `supabase status` or `docker compose logs supabase` | `eyJhbGciOiJ...` (service role) |
| `SUPABASE_JWT_SECRET` | `supabase start` output or `hub/docker-compose.yml` | `super-secret-jwt-token-with-at-least-32-characters-long` |

### 2.3. Configure the hub `.env`

```bash
cd hub
cp .env.example .env
```

Edit `hub/.env` and set:

```env
# --- Primary store ---
PRIMARY_STORAGE=supabase        # <--- critical: switch to Supabase

# --- Supabase credentials (from step 2.2) ---
SUPABASE_URL=http://127.0.0.1:54321
SUPABASE_ANON_KEY=eyJhbGciOiJ...         # <--- anon key from supabase status
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJ...   # <--- service-role key
SUPABASE_JWT_SECRET=super-secret-jwt-token-with-at-least-32-characters-long

# --- Hub JWT secret (must be 32+ chars; the docker-compose default is fine) ---
HUB_JWT_SECRET=orovi-dev-hub-jwt-secret-do-not-use-in-production

# --- CORS (allow the web dev origin) ---
CORS_ALLOWED_ORIGINS=http://localhost:3000,tauri://localhost
```

### 2.4. Run migrations to Supabase

Alembic must migrate the **Postgres** schema (not SQLite) when
`PRIMARY_STORAGE=supabase`. Use the `POSTGRES_URL` resolved from the hub
Settings property (see below).

```bash
# From the hub directory
uv run alembic upgrade head
# The resolver in hub/src/orovi/config/settings.py resolves:
#   postgresql+psycopg2://postgres:postgres@127.0.0.1:54322/postgres
# when SUPABASE_URL points to the local gateway (127.0.0.1:54321).
```

### 2.5. Start the hub with Supabase integration

```bash
uv run uvicorn orovi.main:app --reload
```

The hub will now:
- Verify Supabase JWTs from browser signups (`SUPABASE_JWT_SECRET`)
- Mint hub device JWTs (`HUB_JWT_SECRET`)
- Write profiles, tasks, etc. to Supabase Postgres via PostgREST
- Run the sync engine for local-cache replication

### 2.6. Start the web app

```bash
cd web
npm ci
# Configure web env to point at the running hub + Supabase
cp .env.example .env.local
# Set:
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJ...   # same anon key
NEXT_PUBLIC_HUB_URL=http://localhost:8000        # optional but recommended
SUPABASE_INTERNAL_URL=http://127.0.0.1:54321   # for /supabase rewrites

npm run dev
# App at http://localhost:3000
```

The signup flow:
1. User clicks "Sign up" in the web app → Supabase GoTrue handles
   PKCE/email verification.
2. Supabase returns an access token + session.
3. The web app posts the Supabase token to `POST /api/v1/auth/device-register`.
4. The hub verifies the HMAC on the Supabase JWT using
   `SUPABASE_JWT_SECRET`, then mints a long-lived hub device token.
5. All subsequent `/api/v1/*` calls carry the hub token.
6. Data is written to Supabase Postgres (primary) and replicated to
   local SQLite cache.

---

## 3. Verification commands (reproducible)

Run these from the repo root to verify the setup:

### Hub Python checks

```bash
uv sync --frozen --extra dev

# Lint
uv run ruff check src tests

# Type check
uv run mypy src

# Test suite
uv run pytest -q

# Export + pip-audit (snapshot + security)
uv export --freeze | pip-audit -r requirements.txt -f
```

### Web Node checks

```bash
npm ci

# Type check
npm run typecheck

# Tests
npm run test

# Lint
npm run lint

# Build
npm run build

# Audit dependencies
npm run test:dependencies
```

### Full end-to-end (SQLite-only, no browser auth)

```bash
# 1. Hub (SQLite)
cd hub && uv sync --frozen --extra dev && cp .env.example .env
uv run alembic upgrade head
uv run uvicorn orovi.main:app --reload &

# 2. Web (SQLite, no auth)
cd web && npm ci && npm run dev
# The app will connect to the hub API; all data lives in SQLite.
# No signup / login will work (no Supabase GoTrue), but API endpoints
# are fully functional against the local database.
```

---

## 4. Configuration cheat sheet

| Setting | Purpose | Default | Required for Supabase |
|---|---|---|---|
| `PRIMARY_STORAGE` | `local` or `supabase` | `local` | Set to `supabase` |
| `DATABASE_URL` | SQLite URL (cache/queue) | `sqlite:///./orovi.db` | Leave as-is for SQLite |
| `POSTGRES_URL` | Explicit Postgres DSN for Alembic | *unset* | Set if using a hosted Supabase project (not local CLI stack) |
| `SUPABASE_URL` | Supabase project URL (gateway or hosted) | — | Must point to running stack |
| `SUPABASE_ANON_KEY` | Public key shipped to browsers | — | Required for signup |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side key (bypasses RLS) | — | Required for hub PostgREST calls |
| `SUPABASE_JWT_SECRET` | HMAC secret for JWT verification | — | Required to verify Supabase auth tokens |
| `HUB_JWT_SECRET` | Secret for hub-issued device tokens | `orovi-dev-hub-jwt-secret-do-not-use-in-production` | Must be 32+ chars in production |
| `CORS_ALLOWED_ORIGINS` | Browser access list | `[]` (deny all) | Add `http://localhost:3000` for dev |
| `NEXT_PUBLIC_HUB_URL` | Hub backend URL from the web app | — | Recommended for production builds |
| `SUPABASE_INTERNAL_URL` | Internal Supabase URL for rewrites | — | Used by next.config.ts rewrites |

---

## 5. What remains unverified / known gaps

The following could not be fully validated in this checkout because the
hub and Supabase stack are not running simultaneously:

1. **Runtime auth chain:** the full signup flow (Supabase GoTrue →
   `/api/v1/auth/device-register` → hub JWT verification → data writes)
   has not been traced end-to-end with a live browser and API calls.
2. **RLS posture:** Row Level Security on Supabase tables has not been
   enabled and tested against the anon key.
3. **Alembic → Supabase migration:** running `alembic upgrade head` with
   `PRIMARY_STORAGE=supabase` and a fresh Supabase Postgres has not been
   verified against the current model.
4. **Web build with Supabase env:** `npm run build` with
   `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` set to
   local-stack values has not been performed.
5. **pip-audit result:** the `uv export | pip-audit` pipeline has not been
   executed in this environment.
6. **`supabase status` from `hub/`:** the Supabase CLI project name is
   `"hub"`; running `supabase` commands from the repo root reports
   `Not linked` (see docs/OROVI-AUDIT.md §L-1).

If any of these are deal-breakers for your use case, start with the
SQLite-only path (Section 1) and iterate toward Supabase when the Docker
daemon and project credentials are available.
