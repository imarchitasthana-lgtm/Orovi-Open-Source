#!/bin/bash
# Orovi Hub Docker Entrypoint
# Runs alembic migrations then starts the application

set -euo pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

log_info() {
    echo -e "${GREEN}[orovi-hub]${NC} $*"
}

log_warn() {
    echo -e "${YELLOW}[orovi-hub]${NC} $*"
}

log_error() {
    echo -e "${RED}[orovi-hub]${NC} $*"
}

# ─────────────────────────────────────────────────────────────────
# Environment Validation
# ─────────────────────────────────────────────────────────────────

log_info "Starting Orovi Hub (${OROVI_ENV:-development})"

# An explicitly supplied ALEMBIC_DATABASE_URL targets a scratch or replica
# database for one-off migration work. It is used verbatim and every
# primary-store check below is skipped: the operator is responsible for
# that URL being reachable.
if [[ -n "${ALEMBIC_DATABASE_URL:-}" ]]; then
    log_info "Explicit ALEMBIC_DATABASE_URL supplied — using it verbatim for migrations"
else
    # Validate required environment variables
    if [[ "${PRIMARY_STORAGE:-local}" == "supabase" ]]; then
        log_info "Primary storage: Supabase"

        if [[ -z "${POSTGRES_URL:-}" && -z "${SUPABASE_URL:-}" ]]; then
            log_error "PRIMARY_STORAGE=supabase requires POSTGRES_URL or SUPABASE_URL"
            exit 1
        fi

        if [[ -z "${SUPABASE_SERVICE_ROLE_KEY:-}" ]]; then
            log_error "PRIMARY_STORAGE=supabase requires SUPABASE_SERVICE_ROLE_KEY"
            exit 1
        fi

        if [[ -z "${SUPABASE_JWT_SECRET:-}" ]]; then
            log_error "PRIMARY_STORAGE=supabase requires SUPABASE_JWT_SECRET"
            exit 1
        fi
    else
        log_info "Primary storage: Local (SQLite)"
    fi
fi

# ─────────────────────────────────────────────────────────────────
# Database Migrations
# ─────────────────────────────────────────────────────────────────

run_migrations() {
    log_info "Running database migrations..."

    # Determine the migration target URL
    local migration_url=""

    if [[ -n "${ALEMBIC_DATABASE_URL:-}" ]]; then
        # Explicit override: used verbatim, nothing is derived or overwritten.
        migration_url="${ALEMBIC_DATABASE_URL}"
        log_info "Using explicitly supplied ALEMBIC_DATABASE_URL for migrations"
    elif [[ "${PRIMARY_STORAGE:-local}" == "supabase" ]]; then
        if [[ -n "${POSTGRES_URL:-}" ]]; then
            migration_url="${POSTGRES_URL}"
            log_info "Using POSTGRES_URL for migrations"
        elif [[ -n "${SUPABASE_URL:-}" ]]; then
            # Derive local Supabase CLI Postgres URL from SUPABASE_URL.
            # SUPABASE_URL=http://<host>:54321 (Kong gateway) -> Postgres on
            # the same host at port 54322. Inside Docker <host> is the
            # "supabase" service name and is reachable from this container;
            # 127.0.0.1 would point at the hub container itself.
            if [[ "${SUPABASE_URL}" =~ ^http://([^:/]+):54321$ ]]; then
                local pg_host="${BASH_REMATCH[1]}"
                migration_url="postgresql+psycopg2://postgres:postgres@${pg_host}:54322/postgres"
                log_info "Using local Supabase CLI Postgres at ${pg_host}:54322 for migrations"
            else
                log_error "SUPABASE_URL is not a local Supabase CLI gateway: ${SUPABASE_URL}"
                log_error "PRIMARY_STORAGE=supabase must never fall back to SQLite. Set POSTGRES_URL to the project's connection string."
                exit 1
            fi
        else
            log_error "PRIMARY_STORAGE=supabase requires POSTGRES_URL or SUPABASE_URL"
            exit 1
        fi
    fi

    # For local storage, use DATABASE_URL (SQLite)
    if [[ -z "${migration_url}" ]]; then
        migration_url="${DATABASE_URL:-sqlite:////app/data/orovi.db}"
        log_info "Using DATABASE_URL for migrations"
    fi

    # Never migrate the local SQLite cache when Supabase is the primary store.
    if [[ "${PRIMARY_STORAGE:-local}" == "supabase" && -z "${migration_url}" ]]; then
        log_error "PRIMARY_STORAGE=supabase but no Postgres URL could be resolved"
        exit 1
    fi

    # Export for alembic
    export ALEMBIC_DATABASE_URL="${migration_url}"

    # Run migrations with retry logic (handles DB not ready yet)
    local max_attempts=30
    local attempt=1
    local delay=2

    while [[ $attempt -le $max_attempts ]]; do
        log_info "Migration attempt ${attempt}/${max_attempts}..."

        if alembic upgrade head; then
            log_info "Migrations completed successfully"
            return 0
        fi

        if [[ $attempt -eq $max_attempts ]]; then
            log_error "Migrations failed after ${max_attempts} attempts"
            return 1
        fi

        log_warn "Migration attempt ${attempt} failed, retrying in ${delay}s..."
        sleep $delay
        ((attempt++))
        # Exponential backoff, max 10s
        delay=$((delay * 2))
        [[ $delay -gt 10 ]] && delay=10
    done
}

# Run migrations unless explicitly skipped
if [[ "${SKIP_MIGRATIONS:-false}" != "true" ]]; then
    run_migrations || exit 1
else
    log_warn "SKIP_MIGRATIONS=true — skipping database migrations"
fi

# ─────────────────────────────────────────────────────────────────
# Start Application
# ─────────────────────────────────────────────────────────────────

log_info "Starting Uvicorn server..."

# Use exec to replace shell with uvicorn process (proper signal handling)
exec python -m uvicorn orovi.main:app \
    --host "${HUB_HOST:-0.0.0.0}" \
    --port "${HUB_PORT:-8000}" \
    --workers "${UVICORN_WORKERS:-1}" \
    --log-level "${LOG_LEVEL:-info}" \
    --access-log \
    --proxy-headers \
    --forwarded-allow-ips "*"