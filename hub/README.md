# Orovi Hub — FastAPI on Python 3.12

The hub is the authoritative local brain for **Orovi** — *"Ascend into your
better self."* It runs Ollama, hosts the FastAPI backend, schedules work, and
provides the lifecycle for journal / habits / reading / calendar data.

The web client in `../web/` speaks to this hub through the canonical handshake:
Supabase Auth → `POST /api/v1/auth/device-register` (Supabase JWT verified) →
hub-issued device token → all subsequent calls.

## Stack

- **FastAPI** + **uvicorn**
- **Supabase** Auth (JWT) + Postgres + Storage + Realtime
- **Ollama** local AI (no cloud LLM)
- **SQLAlchemy 2** + **Alembic**
- **Pydantic v2** settings + models
- **structlog** for production logging

## Quickstart (local dev)

```bash
cd hub
uv venv .venv && source .venv/bin/activate
uv pip install -e ".[dev]"
cp .env.example .env

uvicorn orovi.main:app --reload --host 0.0.0.0 --port 8000
pytest -v                                   # in a second shell
```

For a real local end-to-end:

1. Install the Supabase CLI: `brew install supabase/tap/supabase`
2. Run `supabase start` inside `hub/`. The CLI prints the local JWT secret and
   anon key — copy them into `hub/.env` AND `web/.env.local`.
3. In a third shell, sign up via the CLI: `supabase auth sign-up <email>` then
   `supabase auth confirm <email>` to skip email confirmation.
4. Open `http://localhost:3000`, log in with that email, and Orovi's
   two-step handshake will provision a profile + household + device row.

## Project layout

```
hub/
├── src/Orovi/
│   ├── application/            # Services + DTOs + Security (Principal)
│   ├── domain/                 # Entities and value objects
│   ├── infrastructure/         # SQLAlchemy models, Storage adapters, AI
│   ├── presentation/           # FastAPI routers, middleware, responses
│   └── config.py               # Settings (Pydantic Settings)
├── tests/
├── alembic/                    # Schema migrations
├── deploy/                     # systemd unit, etc.
├── pyproject.toml
└── README.md
```

## Phase reading

- **Phase 1 (this stack)**: real Supabase auth + SQLite local cache + Ollama
  chat + FastAPI envelope API. End-to-end works for one local user.
- **Phase 2**: hub-side endpoints for habits + calendar + reading-stable
  contract (the frontend already has the Zod schemas in `web/lib/api/habits.ts`
  and `web/lib/api/calendar.ts`).
- **Phase 3+**: sync engine, realtime subscriptions, extended client surface.

## Safety rails (production)

The hub refuses to boot in production with empty / too-short
`SUPABASE_JWT_SECRET` or `HUB_JWT_SECRET` — see `model_post_init` in
`src/orovi/config/settings.py`. The CORS layer is deny-by-default; production
operators must explicitly opt browser origins in via `CORS_ALLOWED_ORIGINS`.

## Note on package name

The internal Python package is `Orovi`; its identifier matches the
Alembic revision directory (`hub/src/Orovi/...`), the SQLite table
prefixes, and the `primary_store` keys.
