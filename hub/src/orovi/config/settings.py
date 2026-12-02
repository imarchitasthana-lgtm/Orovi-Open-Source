"""Application settings loaded from environment variables."""

from functools import lru_cache
from typing import Annotated
from urllib.parse import urlparse

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


class Settings(BaseSettings):
    """Hub configuration."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        # Accept both ``field_name=`` and ``ALIAS_NAME=`` as init kwargs.
        # Without this, ``Settings(cors_allowed_origins=[...])`` was
        # silently dropped to the default ``[]`` because pydantic-settings
        # only honours the alias key. See Phase 4 batch-1 launch report.
        populate_by_name=True,
    )

    orovi_env: str = Field(default="development", alias="OROVI_ENV")
    log_level: str = Field(default="info", alias="LOG_LEVEL")
    hub_host: str = Field(default="0.0.0.0", alias="HUB_HOST")
    hub_port: int = Field(default=8000, alias="HUB_PORT")

    max_request_body_bytes: int = Field(default=2_097_152, gt=0, alias="MAX_REQUEST_BODY_BYTES")
    ai_requests_per_minute: int = Field(default=20, gt=0, alias="AI_REQUESTS_PER_MINUTE")
    ai_request_burst: int = Field(default=5, gt=0, alias="AI_REQUEST_BURST")
    max_concurrent_requests: int = Field(default=32, gt=0, alias="MAX_CONCURRENT_REQUESTS")
    requests_per_minute: int = Field(default=600, gt=0, alias="REQUESTS_PER_MINUTE")
    request_burst: int = Field(default=120, gt=0, alias="REQUEST_BURST")
    request_body_timeout_seconds: float = Field(
        default=10.0, gt=0, alias="REQUEST_BODY_TIMEOUT_SECONDS"
    )

    # ``DATABASE_URL`` is the LOCAL SQLite database. It is NOT the
    # migration target when ``PRIMARY_STORAGE=supabase`` — see
    # ``postgres_url`` and ``resolved_postgres_url`` below. Conflating
    # the two is precisely the bug that left the hosted Postgres schema
    # two revisions stale while every Alembic run silently rewrote a
    # file on disk (docs/OROVI-AUDIT.md C-1).
    database_url: str = Field(default="sqlite:///./orovi.db", alias="DATABASE_URL")

    # The Postgres/Supabase database that Alembic migrates when
    # ``PRIMARY_STORAGE=supabase``. Leave unset to derive the local
    # Supabase CLI stack URL from ``SUPABASE_URL``; set it explicitly
    # for a hosted project (Supabase dashboard → Database → Connection
    # string → URI). Never logged: it contains the DB password.
    postgres_url: str | None = Field(default=None, alias="POSTGRES_URL")

    supabase_url: str | None = Field(default=None, alias="SUPABASE_URL")
    supabase_anon_key: str | None = Field(default=None, alias="SUPABASE_ANON_KEY")
    supabase_service_role_key: str | None = Field(default=None, alias="SUPABASE_SERVICE_ROLE_KEY")
    # ``supabase_jwt_secret`` defaults to ``""`` only for development. In
    # production the loader refuses to construct ``Settings`` without a
    # 32+ character secret; any forged JWT would otherwise be accepted
    # because the HMAC key would be empty (see ADR-006).
    supabase_jwt_secret: str = Field(default="", alias="SUPABASE_JWT_SECRET")
    supabase_jwt_audience: str = Field(default="authenticated", alias="SUPABASE_JWT_AUDIENCE")
    hub_jwt_secret: str | None = Field(default=None, alias="HUB_JWT_SECRET")

    # Cross-origin browser clients: ``NoDecode`` tells pydantic-settings
    # to pass the raw env string into the field instead of trying to
    # JSON-decode it. The ``mode="before"`` validator below then splits
    # on commas. Without ``NoDecode`` pydantic-settings raises because
    # ``http://localhost:3000`` is not valid JSON.
    cors_allowed_origins: Annotated[list[str], NoDecode] = Field(
        # Deliberately empty default. ``http://localhost:3000`` is
        # added in ``model_post_init`` ONLY when ``OROVI_ENV``
        # resolves to ``development`` so a freshly cloned checkout
        # works against the hub without an operator editing config.
        # Production callers MUST set ``CORS_ALLOWED_ORIGINS`` to
        # their real domain — the default deny list is explicit so a
        # misconfigured production deploy does NOT quietly include
        # ``http://localhost:3000``.
        default_factory=list,
        alias="CORS_ALLOWED_ORIGINS",
    )

    # "local" | "supabase". Defaults to "local" so a checkout with no
    # ``.env`` runs on SQLite instead of claiming a Supabase project it
    # has no credentials for; ``PRIMARY_STORAGE=supabase`` is validated
    # fail-closed in ``model_post_init``. See ADR-002 / ADR-008.
    primary_storage: str = Field(default="local", alias="PRIMARY_STORAGE")

    # Account-owned external calendar OAuth. Never exposed to web clients.
    calendar_public_url: str | None = Field(default=None, alias="CALENDAR_PUBLIC_URL")
    calendar_token_encryption_key: str | None = Field(
        default=None, alias="CALENDAR_TOKEN_ENCRYPTION_KEY"
    )
    google_calendar_client_id: str | None = Field(default=None, alias="GOOGLE_CALENDAR_CLIENT_ID")
    google_calendar_client_secret: str | None = Field(
        default=None, alias="GOOGLE_CALENDAR_CLIENT_SECRET"
    )
    microsoft_calendar_client_id: str | None = Field(
        default=None, alias="MICROSOFT_CALENDAR_CLIENT_ID"
    )
    microsoft_calendar_client_secret: str | None = Field(
        default=None, alias="MICROSOFT_CALENDAR_CLIENT_SECRET"
    )

    # AI layer tunables (ADR-010 / ADR-011 / ADR-012).
    ai_request_timeout_seconds: float = Field(
        default=60.0, gt=0, alias="AI_REQUEST_TIMEOUT_SECONDS"
    )
    ai_health_cache_ttl_seconds: float = Field(default=30.0, alias="AI_HEALTH_CACHE_TTL_SECONDS")
    ai_default_temperature: float = Field(default=0.7, alias="AI_DEFAULT_TEMPERATURE")
    ai_default_max_tokens: int = Field(default=4096, alias="AI_DEFAULT_MAX_TOKENS")
    ai_context_total_tokens: int = Field(default=4096, alias="AI_CONTEXT_TOTAL_TOKENS")
    ai_disabled: bool = Field(default=False, alias="AI_DISABLED")

    # AI requests use the configured cloud provider. Credentials stay
    # server-side; prompts and allowed context are sent to that provider.
    ai_key_encryption_key: str | None = Field(default=None, alias="AI_KEY_ENCRYPTION_KEY")
    cloud_ai_enabled: bool = Field(default=False, alias="CLOUD_AI_ENABLED")
    cloud_ai_base_url: str = Field(
        default="https://openrouter.ai/api/v1", alias="CLOUD_AI_BASE_URL"
    )
    cloud_ai_api_key: str | None = Field(default=None, alias="CLOUD_AI_API_KEY")
    cloud_ai_default_model: str = Field(
        default="nvidia/nemotron-3.5-lightning:free", alias="CLOUD_AI_DEFAULT_MODEL"
    )

    # ------------------------------------------------------------------
    # Social publishing (launch pipeline)
    # ------------------------------------------------------------------
    # Dry-run is always available. A real publish requires
    # ``SOCIAL_ENABLED=true`` AND the selected provider's keys; an
    # unconfigured real publish fails closed with ``social_not_configured``
    # (503) instead of silently no-oping. See docs/Marketing.md §4 and
    # §6 for the launch drafts this pipeline publishes.
    social_enabled: bool = Field(default=False, alias="SOCIAL_ENABLED")
    # "x_api_v2" (X API v2, OAuth 1.0a user context) | "webhook"
    # (Buffer / Make / n8n style endpoint that accepts a JSON payload).
    social_provider: str = Field(default="webhook", alias="SOCIAL_PROVIDER")
    social_webhook_url: str | None = Field(default=None, alias="SOCIAL_WEBHOOK_URL")
    social_webhook_token: str | None = Field(default=None, alias="SOCIAL_WEBHOOK_TOKEN")
    social_x_api_key: str | None = Field(default=None, alias="SOCIAL_X_API_KEY")
    social_x_api_secret: str | None = Field(default=None, alias="SOCIAL_X_API_SECRET")
    social_x_access_token: str | None = Field(default=None, alias="SOCIAL_X_ACCESS_TOKEN")
    social_x_access_token_secret: str | None = Field(
        default=None, alias="SOCIAL_X_ACCESS_TOKEN_SECRET"
    )
    # Landing URL substituted for the literal ``[url]`` token in drafts.
    social_launch_url: str | None = Field(default=None, alias="SOCIAL_LAUNCH_URL")

    # ------------------------------------------------------------------
    # SMTP — thank-you emails for the public beta waitlist
    # ------------------------------------------------------------------
    # Optional by design: the waitlist works without SMTP. When these
    # are unset the signup succeeds and the API truthfully reports
    # ``email_sent=False`` — the app never claims an email was sent
    # unless a real provider actually sent it.
    smtp_host: str | None = Field(default=None, alias="SMTP_HOST")
    smtp_port: int = Field(default=587, alias="SMTP_PORT")
    smtp_user: str | None = Field(default=None, alias="SMTP_USER")
    smtp_password: str | None = Field(default=None, alias="SMTP_PASSWORD")
    smtp_timeout_seconds: float = Field(default=10.0, alias="SMTP_TIMEOUT_SECONDS")
    # Display From: for the waitlist thank-you, e.g. "Orovi <orovilife@gmail.com>"
    waitlist_from_email: str | None = Field(default=None, alias="WAITLIST_FROM_EMAIL")

    # ------------------------------------------------------------------
    # Validators
    # ------------------------------------------------------------------

    @field_validator("cors_allowed_origins", mode="before")
    @classmethod
    def _parse_cors_origins(cls, value: list[str] | str) -> list[str]:
        """Accept single origin, CSV list, and whitespace-padded inputs.

        Behaviour matrix (Phase 4 batch-1 regression contract):

        * ``Settings()`` → ``[]`` (deny by default — secure).
        * ``Settings(cors_allowed_origins=["https://a"])`` →
          ``["https://a"]`` (requires ``populate_by_name=True``).
        * ``Settings(CORS_ALLOWED_ORIGINS=["https://a"])`` →
          ``["https://a"]``.
        * Env ``CORS_ALLOWED_ORIGINS=https://a.example.com`` →
          ``["https://a.example.com"]``.
        * Env ``CORS_ALLOWED_ORIGINS=https://a, https://b`` →
          ``["https://a", "https://b"]`` (whitespace ignored).
        * Env ``CORS_ALLOWED_ORIGINS=`` / ``","`` / whitespace-only →
          ``[]``.
        * Wildcard ``"*"`` is preserved verbatim so
          :func:`install_security_middleware` can fail-fast on the
          CORS spec violation (wildcard + credentials is forbidden).
        """
        if isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        return value

    # ------------------------------------------------------------------
    # Properties + fail-closed guard rails
    # ------------------------------------------------------------------

    @property
    def is_development(self) -> bool:
        return self.orovi_env.lower() == "development"

    @property
    def is_production(self) -> bool:
        return self.orovi_env.lower() == "production"

    @property
    def uses_supabase(self) -> bool:
        """True when Supabase Postgres is the primary store."""
        return self.primary_storage.lower() == "supabase"

    @property
    def resolved_postgres_url(self) -> str | None:
        """The Postgres DSN Alembic should migrate, or ``None``.

        Resolution order:

        1. ``POSTGRES_URL`` verbatim — required for a hosted Supabase
           project, whose pooler host cannot be inferred from
           ``SUPABASE_URL``.
        2. The local Supabase CLI stack: a loopback ``SUPABASE_URL`` on
           the API gateway port (``54321``) implies Postgres on
           ``54322`` with the CLI's fixed development credentials.
           This is a hard-coded *local development* convention, not a
           secret; the CLI creates exactly these values on
           ``supabase start``.
        3. ``None`` — the caller must fail rather than guess.
        """
        if self.postgres_url:
            return self.postgres_url
        if not self.supabase_url:
            return None
        parsed = urlparse(self.supabase_url)
        is_local_gateway = (
            parsed.hostname in {"127.0.0.1", "localhost", "::1"}
            and (parsed.port or (443 if parsed.scheme == "https" else 80)) == 54321
        )
        if is_local_gateway:
            return "postgresql+psycopg2://postgres:postgres@127.0.0.1:54322/postgres"
        return None

    @property
    def ai_default_active_model(self) -> str:
        """One configured cloud model for chat, summaries, and agents."""
        return f"cloud:{self.cloud_ai_default_model.removeprefix('cloud:').strip()}"

    def model_post_init(self, __context: object) -> None:
        """Fail-closed guard rails for production.

        Reject obviously unsafe configurations in production:
        * Empty or too-short Supabase JWT secret (would accept any
          HS256 token signed with that key).
        * Missing hub JWT secret — production deployments MUST set
          ``HUB_JWT_SECRET`` explicitly per ADR-006; falling back to
          ``SUPABASE_JWT_SECRET`` would couple device-token rotation
          to user-token rotation.
        * Too-short hub JWT secret when set.

        In development, short secrets and unset hub secrets are allowed
        to keep local dev friction low. When ``HUB_JWT_SECRET`` is
        unset in development we fall back to a stable 32+ character
        string so the JWT encoder/decoder doesn't use an empty HMAC
        key (which ``python-jose`` refuses to sign). The fallback is
        ONLY for ``OROVI_ENV=development``; production refuses to
        boot without an explicit hub secret.
        """

        # Fail closed: a store the app cannot reach is a configuration
        # error, not something to discover as a 500 on the first query.
        # The hub reads and writes Supabase exclusively through
        # PostgREST using the service-role key, so both are required.
        if self.uses_supabase and not (self.supabase_url and self.supabase_service_role_key):
            raise ValueError(
                "PRIMARY_STORAGE=supabase requires SUPABASE_URL and "
                "SUPABASE_SERVICE_ROLE_KEY; set PRIMARY_STORAGE=local to run on SQLite"
            )

        if self.is_production:
            if len(self.supabase_jwt_secret) < 32:
                raise ValueError("SUPABASE_JWT_SECRET must be at least 32 characters in production")
            if self.hub_jwt_secret is None:
                raise ValueError(
                    "HUB_JWT_SECRET must be set in production "
                    "(no fallback to SUPABASE_JWT_SECRET; see ADR-006)"
                )
            if len(self.hub_jwt_secret) < 32:
                raise ValueError("HUB_JWT_SECRET must be at least 32 characters in production")
            if self.cloud_ai_enabled and not self.ai_disabled and not self.cloud_ai_api_key:
                raise ValueError(
                    "CLOUD_AI_API_KEY must be set when CLOUD_AI_ENABLED=true in production"
                )
            if self.social_enabled:
                if self.social_provider == "x_api_v2" and not (
                    self.social_x_api_key
                    and self.social_x_api_secret
                    and self.social_x_access_token
                    and self.social_x_access_token_secret
                ):
                    raise ValueError(
                        "SOCIAL_ENABLED requires SOCIAL_X_API_KEY, SOCIAL_X_API_SECRET, "
                        "SOCIAL_X_ACCESS_TOKEN and SOCIAL_X_ACCESS_TOKEN_SECRET in production"
                    )
                if self.social_provider == "webhook" and not self.social_webhook_url:
                    raise ValueError("SOCIAL_ENABLED requires SOCIAL_WEBHOOK_URL in production")
        else:
            # Development-only fallback so the local login flow can
            # issue verifiable hub JWTs without forcing operators to
            # generate a secret before the very first ``uvicorn``
            # invocation.
            if not self.hub_jwt_secret:
                self.hub_jwt_secret = "orovi-dev-hub-jwt-secret-do-not-use-in-production"

            # Default-deny CORS in non-development environments; opt
            # the local Next.js dev server in ONLY when ``OROVI_ENV``
            # resolves to ``development``. Without this guard, an
            # operator who deploys with the default config silently
            # trusts ``http://localhost:3000`` from public production
            # — a real exploitable confusion vector once a deploy
            # pipeline forgets to set ``CORS_ALLOWED_ORIGINS``.
            if not self.cors_allowed_origins and self.orovi_env.lower() == "development":
                self.cors_allowed_origins = ["http://localhost:3000"]


@lru_cache
def get_settings() -> Settings:
    return Settings()
