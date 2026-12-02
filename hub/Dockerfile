# Orovi Hub — production Dockerfile
# Multi-stage: builder installs deps, runtime copies only what's needed.
# Runs as non-root user (uid 1000) for security.

# ---- Builder ----
FROM python:3.12-slim AS builder

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

# System deps for psycopg2 and any native wheels
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install Python dependencies into a virtualenv for clean copy
RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

# Copy dependency manifests and source for editable install
COPY pyproject.toml README.md ./
COPY src/ ./src/
RUN pip install --upgrade pip setuptools wheel && \
    pip install -e .

# ---- Runtime ----
FROM python:3.12-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PATH="/opt/venv/bin:$PATH" \
    OROVI_ENV=production

# Non-root user (matches typical host uid for bind mounts)
RUN groupadd -r -g 1000 orovi && \
    useradd -r -u 1000 -g orovi -d /app -s /sbin/nologin orovi

# Runtime system deps (libpq for psycopg2)
RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq5 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy virtualenv from builder
COPY --from=builder /opt/venv /opt/venv

# Copy application code
COPY --chown=orovi:orovi src/ ./src/
COPY --chown=orovi:orovi alembic/ ./alembic/
COPY --chown=orovi:orovi alembic.ini ./
COPY --chown=orovi:orovi pyproject.toml ./

# The .env file is NOT baked in — it must be supplied at runtime via
# `docker run --env-file` or Docker Compose `env_file`. This keeps secrets
# out of the image and makes the same image portable across environments.

# Copy entrypoint script
COPY --chown=orovi:orovi docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

# Ensure the data directory exists and is writable for SQLite
RUN mkdir -p /app/data && chown orovi:orovi /app/data

USER orovi

EXPOSE 8000

# Healthcheck uses the existing /health endpoint
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD python -c "import httpx; httpx.get('http://localhost:8000/health', timeout=3).raise_for_status()" || exit 1

# Entrypoint runs migrations (idempotent) then starts uvicorn
ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]