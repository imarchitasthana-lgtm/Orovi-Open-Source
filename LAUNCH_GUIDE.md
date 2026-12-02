# Orovi beta launch guide

Updated September 30, 2026. This is a verification checklist, not a claim that a deployment or store release has passed.

## Run the current checkout

From the repository root:

```bash
cd hub
python3 -m venv .venv
source .venv/bin/activate
pip install -e '.[dev]'
```

Use Python 3.12 or newer. Copy `hub/.env.example` to `hub/.env` only if no configuration exists. Configure the matching Supabase project and authentication secrets; do not overwrite existing secrets. Start the API from `hub/`:

```bash
uvicorn orovi.main:app --reload --host 127.0.0.1 --port 8000
```

In a separate terminal, from the repository root:

```bash
cd web
npm ci
npm run dev
```

The UI is Next.js, normally at http://localhost:3000. Copy `web/.env.example` to `web/.env.local` only if it does not exist, then configure its Supabase URL and public key to match the hub.

The desktop shell has its own setup and platform prerequisites in [desktop/README.md](desktop/README.md). Native mobile release readiness has not been established by this guide.

## Choose the data destination deliberately

- `PRIMARY_STORAGE=local`: SQLite is the primary store. Its file must survive restarts.
- `PRIMARY_STORAGE=supabase`: Supabase is the primary store. `POSTGRES_URL` selects the PostgreSQL migration target; `DATABASE_URL` still describes the local SQLite database.
- Do not use an ephemeral hosting filesystem for authoritative SQLite records or pending offline writes.

Before a migration, back up the intended database and confirm the environment points at it. Inspect the existing migration graph; do not generate another migration just to start the app.

```bash
cd hub
alembic heads
alembic current
# After confirming the target and reviewing pending migrations:
alembic upgrade head
```

## Hosted configuration

See [hosting and product review](docs/PRODUCT-AND-HOSTING-REVIEW.md) for the free-tier tradeoffs.

For the frontend's same-origin API proxy, set `HUB_INTERNAL_URL` to the reachable backend URL and `NEXT_PUBLIC_HUB_URL` to the frontend origin. Set `NEXT_PUBLIC_APP_URL` to that frontend origin. Supply these before the Next.js build because public values and rewrites are build configuration. Configure public Supabase auth values separately; never expose the service-role key as a `NEXT_PUBLIC_` variable.

On the hub, set `OROVI_ENV=production`, the primary store configuration, authentication secrets, and explicit `CORS_ALLOWED_ORIGINS`. Configure `CLOUD_AI_BASE_URL`, `CLOUD_AI_DEFAULT_MODEL`, and backend-only `CLOUD_AI_API_KEY`, then enable `CLOUD_AI_ENABLED=true`. Orovi uses cloud AI throughout; local inference and model downloads have been removed. Keep `AI_DISABLED=true` until the provider is configured and tested.

Run database migrations as an explicit release step. The current Docker entrypoint starts Uvicorn; it does not run migrations.

## Verification before inviting users

```bash
# From web/
npm run typecheck
npm test
npm run build

# From hub/, with its virtual environment active
python -m pytest -q
```

Complete these checks on a staging deployment with two disposable accounts:

- Register, log in, refresh, sign out, and recover an account.
- Create and edit tasks, journal entries, goals, and records; confirm persistence after restart and in another browser.
- Confirm the second account cannot read or change the first account's data, including through the database API.
- Propose a day, approve it, confirm calendar blocks, then undo. Change a task after a proposal and confirm stale approval is rejected.
- Disconnect and reconnect; verify the UI accurately describes whether a write was saved. Do not claim complete offline support without exercising recovery.
- Export data and verify its contents. Exercise account deletion with disposable data.
- Restore a backup into a separate environment and confirm the records are usable.
- Verify AI-unavailable behavior leaves ordinary task and calendar operations usable.

Record results and failures. Passing unit tests alone does not establish hosted persistence, authorization, backup recovery, or desktop release readiness.

## Account confirmation

In Supabase Auth, set the Site URL to the public web origin and allow that origin's `/auth/callback` redirect. For development, also allow the actual localhost origin and `/auth/callback` path used by the preview. Keep production entries exact; do not use broad production wildcards.

Email-confirmation signup returns a bare user, not an authenticated session. Orovi shows a check-inbox message. The callback validates the returned access token with Auth before device registration and immediately removes credentials from the address bar. An expired link leads back to sign in. If the account is created but the hub is unavailable, sign in again when the hub is reachable; do not create a duplicate account.

Before release, with the services running, check account creation, delivery of a real confirmation email, callback, sign in, reload, sign out and isolation between two accounts. Offline regression tests do not verify SMTP delivery, redirect allowlists or hosted signing-key compatibility.
