# Setup

## Prerequisites

- Python 3.12+
- `pip` or another PEP 517 installer
- (Optional) Docker and Docker Compose
- (Optional) a configured cloud AI provider
- (Optional) Supabase project for production primary storage

## Local Development

1. **Create and activate a virtual environment:**
   ```bash
   cd hub
   python3 -m venv .venv
   source .venv/bin/activate
   ```

2. **Install in editable mode with dev dependencies:**
   ```bash
   pip install -e ".[dev]"
   ```

3. **Configure environment variables:**
   ```bash
   cp .env.example .env
   # Edit .env with your Supabase and cloud AI settings.
   ```

4. **Verify test status:**
   ```bash
   pytest            # full suite
   pytest tests/unit # unit only
   ```

5. **Run the hub:**
   ```bash
   uvicorn orovi.main:app --reload --host 0.0.0.0 --port 8000
   ```

## Environment Variables

Every key listed in `hub/.env.example` MUST exist in `.env` (or be
present in your environment) for the hub to start. Pydantic falls
back to the field default if a key is missing — keep the example
file as the single source of truth for what is configurable.

| Variable | Purpose | Example |
|----------|---------|---------|
| `OROVI_ENV` | `development` or `production` | `development` |
| `LOG_LEVEL` | Python logging level | `info` |
| `HUB_HOST` | uvicorn bind host | `0.0.0.0` |
| `HUB_PORT` | uvicorn bind port | `8000` |
| `DATABASE_URL` | Local SQLite URL (cache + queue) | `sqlite:///./orovi.db` |
| `PRIMARY_STORAGE` | `local` (SQLite primary) or `supabase` | `local` |
| `SUPABASE_URL` | Supabase project URL | `https://...supabase.co` |
| `SUPABASE_ANON_KEY` | Public anon key | `ey...` |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key (server) | `ey...` |
| `SUPABASE_JWT_SECRET` | JWT secret for token verification | `...` |
| `SUPABASE_JWT_AUDIENCE` | Expected `aud` claim | `authenticated` |
| `HUB_JWT_SECRET` | Secret for hub-issued device tokens | `...` |
| `CLOUD_AI_BASE_URL` | Cloud AI API URL | `https://openrouter.ai/api/v1` |
| `CLOUD_AI_API_KEY` | Backend-only provider credential | unset |
| `CLOUD_AI_ENABLED` | Enable configured cloud AI | `false` |

## Schema Migrations (Alembic)

Schema is owned by Alembic. The initial migration
(`hub/alembic/versions/20260727_1933_initial_schema.py`) produces every
Phase 0 table. Run migrations against your `DATABASE_URL` BEFORE
starting the service.

```bash
cd hub

# Apply pending migrations
DATABASE_URL='sqlite:///./orovi.db' alembic upgrade head

# Generate a new migration after model changes
DATABASE_URL='sqlite:///./orovi.db' alembic revision --autogenerate -m "message"

# Roll back the last migration
alembic downgrade -1

# Inspect the current revision
alembic current
```

`render_as_batch=True` is enabled automatically for SQLite URLs so
`ALTER TABLE` operations evolve cleanly. Production deployments run
`alembic upgrade head` as a pre-start step (e.g. systemd
`ExecStartPre=`).

## Docker Compose

```bash
docker compose up --build
```

See `hub/docker-compose.yml` for service definitions.

## Systemd

Install the unit file from `hub/deploy/orovi-api.service` and adjust paths. Add an `ExecStartPre=`
line to run `alembic upgrade head` before launching uvicorn:

```ini
[Service]
ExecStartPre=/opt/orovi-hub/.venv/bin/alembic upgrade head
ExecStart=/opt/orovi-hub/.venv/bin/uvicorn orovi.main:app --host 0.0.0.0 --port 8000
```

## Testing with Local Storage

Set `PRIMARY_STORAGE=local` to use SQLite as the primary store (useful for offline development and tests).

## Testing Authentication

Tests use a fake Supabase JWT signed with `test-supabase-secret`. The conftest also sets `HUB_JWT_SECRET`
to `test-hub-secret`. In production, set `SUPABASE_JWT_SECRET` to your Supabase project's JWT secret and
`HUB_JWT_SECRET` to a distinct 32-byte random value (see [Security.md](Security.md)).
