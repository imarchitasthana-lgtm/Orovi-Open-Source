"""JWT creation and verification helpers."""

from __future__ import annotations

import time
import uuid
from datetime import UTC, datetime, timedelta
from threading import Lock
from typing import Any

import httpx
import jwt
from jwt import PyJWTError
from jwt.algorithms import get_default_algorithms

from orovi.config import Settings


class TokenError(Exception):
    """Raised when a token cannot be verified or decoded."""


# In-memory blocklist for revoked hub tokens (jti -> expiry timestamp).
# In production, replace with Redis-backed blocklist with TTL.
_token_blocklist: dict[str, float] = {}
_blocklist_lock = Lock()
_BLOCKLIST_CLEANUP_INTERVAL = 300  # seconds


def _cleanup_blocklist() -> None:
    """Remove expired entries from the blocklist."""
    now = time.time()
    with _blocklist_lock:
        expired = [jti for jti, exp in _token_blocklist.items() if exp <= now]
        for jti in expired:
            del _token_blocklist[jti]


def revoke_token(jti: str, exp: float) -> None:
    """Add a token's jti to the blocklist until its expiry."""
    _cleanup_blocklist()
    with _blocklist_lock:
        _token_blocklist[jti] = exp


def is_token_revoked(jti: str) -> bool:
    """Check if a token's jti is in the blocklist."""
    _cleanup_blocklist()
    with _blocklist_lock:
        return jti in _token_blocklist


# Single source of truth for the hub device JWT audience claim, shared
# between ``HubTokenManager.create`` and ``HubTokenManager.decode``.
HUB_TOKEN_AUDIENCE = "hub-device"


# Supabase Auth signs user tokens with one of two schemes: legacy
# shared-secret HS256 (verified against the project JWT secret) or
# ES256 signed by the project's EC signing key (verified against the
# public key advertised at the auth server's JWKS endpoint). We fetch
# the JWKS once and cache it briefly — keys rotate rarely and a stale
# cache only delays key pickup by the TTL, never breaks verification.
_JWKS_CACHE_TTL_SECONDS = 300

_jwks_cache: dict[str, tuple[float, dict[str, Any]]] = {}


def supabase_jwks_url(settings: Settings) -> str | None:
    """Public JWKS endpoint for the configured Supabase project."""

    # ``getattr`` keeps minimal/fake settings objects (e.g. tests that
    # only carry the JWT secret) working: they fall back to HS256-only
    # verification, which is correct for a project without a reachable
    # auth server.
    url = getattr(settings, "supabase_url", None)
    if not url:
        return None
    return f"{url.rstrip('/')}/auth/v1/.well-known/jwks.json"


def _fetch_jwks(jwks_url: str) -> dict[str, Any]:
    """Fetch (and cache) the JWKS document for a Supabase project."""

    now = time.monotonic()
    cached = _jwks_cache.get(jwks_url)
    if cached is not None and now - cached[0] < _JWKS_CACHE_TTL_SECONDS:
        return cached[1]
    response = httpx.get(jwks_url, timeout=5.0)
    response.raise_for_status()
    payload = response.json()
    if not isinstance(payload, dict):
        raise ValueError("Invalid JWKS response")
    _jwks_cache[jwks_url] = (now, payload)
    return payload


class SupabaseTokenVerifier:
    """Verifies Supabase Auth JWTs using the project's signing material.

    Supports both schemes Supabase Auth issues today:

    * ``HS256`` — verified with the project's shared JWT secret.
    * ``ES256`` — verified against the public key fetched from the
      auth server's JWKS endpoint (matched by the token's ``kid``).
      This is what modern GoTrue emits for user access tokens.

    ``jwks_url`` is required for ES256 tokens; without it those tokens
    are rejected as unsupported rather than silently mis-verified.
    """

    def __init__(
        self,
        secret: str,
        audience: str = "authenticated",
        *,
        jwks_url: str | None = None,
    ) -> None:
        self._secret = secret
        self._audience = audience
        self._jwks_url = jwks_url

    def decode(self, token: str) -> dict[str, Any]:
        try:
            header = jwt.get_unverified_header(token)
            alg = header.get("alg")
            if alg == "HS256":
                return jwt.decode(
                    token,
                    self._secret,
                    algorithms=["HS256"],
                    audience=self._audience,
                )
            if alg == "ES256":
                key = self._es256_public_key(header)
                return jwt.decode(
                    token,
                    key,
                    algorithms=["ES256"],
                    audience=self._audience,
                )
            raise TokenError(f"Unsupported Supabase token algorithm: {alg}")
        except PyJWTError as exc:
            raise TokenError("Invalid Supabase token") from exc

    def _es256_public_key(self, header: dict[str, Any]) -> Any:
        kid = header.get("kid")
        if not self._jwks_url or not kid:
            raise TokenError("ES256 Supabase token requires a JWKS URL and a 'kid' claim")
        jwks = _fetch_jwks(self._jwks_url)
        for jwk_dict in jwks.get("keys", []):
            if jwk_dict.get("kid") == kid:
                algorithms = get_default_algorithms()
                ec_alg = algorithms.get("ES256")
                if ec_alg is None:
                    raise TokenError("ES256 algorithm not available in PyJWT")
                return ec_alg.from_jwk(jwk_dict)
        raise TokenError(f"No JWKS key found for kid {kid}")


class HubTokenManager:
    """Creates and verifies hub-issued device tokens."""

    def __init__(self, secret: str) -> None:
        self._secret = secret

    def create(
        self,
        device_id: uuid.UUID,
        profile_id: uuid.UUID,
        *,
        device_name: str | None = None,
        device_platform: str | None = None,
        household_id: uuid.UUID | None = None,
        ttl_days: int = 30,
    ) -> str:
        """Create a hub device JWT carrying identifying claims.

        The optional metadata (``device_name``, ``device_platform``,
        ``household_id``) is embedded so the Principal decoder can
        populate those fields without an extra DB lookup on the
        hot auth path.

        Includes a ``jti`` (JWT ID) claim to enable token revocation
        via a blocklist with TTL matching the token expiry.
        """

        now = datetime.now(UTC)
        payload: dict[str, Any] = {
            "sub": str(profile_id),
            "device_id": str(device_id),
            "iat": now,
            "exp": now + timedelta(days=ttl_days),
            "aud": HUB_TOKEN_AUDIENCE,
            "jti": uuid.uuid4().hex,
        }
        if device_name is not None:
            payload["device_name"] = device_name
        if device_platform is not None:
            payload["device_platform"] = device_platform
        if household_id is not None:
            payload["household_id"] = str(household_id)
        encoded = jwt.encode(payload, self._secret, algorithm="HS256")
        return encoded.decode("ascii") if isinstance(encoded, bytes) else encoded

    def decode(self, token: str) -> dict[str, Any]:
        try:
            payload = jwt.decode(
                token,
                self._secret,
                algorithms=["HS256"],
                audience=HUB_TOKEN_AUDIENCE,
            )
            # Check if token has been revoked via blocklist
            jti = payload.get("jti")
            if jti and is_token_revoked(jti):
                raise TokenError("Token has been revoked")
            return payload
        except PyJWTError as exc:
            raise TokenError("Invalid hub token") from exc


def get_supabase_verifier(settings: Settings) -> SupabaseTokenVerifier:
    return SupabaseTokenVerifier(
        settings.supabase_jwt_secret,
        settings.supabase_jwt_audience,
        jwks_url=supabase_jwks_url(settings),
    )


def get_hub_token_manager(settings: Settings) -> HubTokenManager:
    """Return a HubTokenManager using the dedicated hub JWT secret.

    In production, HUB_JWT_SECRET must be set explicitly (validated in
    Settings.model_post_init). In development, a stable fallback is provided
    by Settings so the hub can start without manual secret generation.

    We DO NOT fall back to SUPABASE_JWT_SECRET — doing so would couple
    device-token rotation to user-token rotation, allowing a single key
    compromise to invalidate both token types.
    """
    if not settings.hub_jwt_secret:
        raise ValueError(
            "HUB_JWT_SECRET is not configured. Set it in .env or ensure "
            "OROVI_ENV=development for the automatic fallback."
        )
    return HubTokenManager(settings.hub_jwt_secret)


def decode_hub_token(token: str, *, settings: Settings) -> dict[str, Any]:
    """Convenience wrapper: decode a hub device JWT using the configured secret."""

    return get_hub_token_manager(settings).decode(token)


def decode_supabase_token(token: str, *, settings: Settings) -> dict[str, Any]:
    """Convenience wrapper: decode a Supabase Auth JWT using the configured secret."""

    return get_supabase_verifier(settings).decode(token)
