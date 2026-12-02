"""Unit tests for Principal decoding (Supabase + hub device tokens)."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime, timedelta

import jwt
import pytest

from orovi.application.security.principal import Principal, decode_any_token
from orovi.config import Settings
from orovi.infrastructure.security.tokens import TokenError


def _settings() -> Settings:
    return Settings(
        DATABASE_URL="sqlite:///:memory:",
        SUPABASE_JWT_SECRET="test-supabase-secret",
        SUPABASE_JWT_AUDIENCE="authenticated",
        HUB_JWT_SECRET="test-hub-secret",
    )


def _supabase_token(sub: uuid.UUID, *, email: str = "alice@example.com") -> str:
    now = datetime.now(UTC)
    return jwt.encode(
        {
            "sub": str(sub),
            "email": email,
            "role": "authenticated",
            "aud": "authenticated",
            "iat": now,
            "exp": now + timedelta(minutes=5),
        },
        "test-supabase-secret",
        algorithm="HS256",
    )


def _hub_token(
    device_id: uuid.UUID,
    profile_id: uuid.UUID,
    *,
    device_name: str = "Test Tablet",
    device_platform: str = "tablet",
    household_id: uuid.UUID | None = None,
    secret: str = "test-hub-secret",
) -> str:
    now = datetime.now(UTC)
    payload: dict[str, object] = {
        "sub": str(profile_id),
        "device_id": str(device_id),
        "device_name": device_name,
        "device_platform": device_platform,
        "aud": "hub-device",
        "iat": now,
        "exp": now + timedelta(days=1),
    }
    if household_id is not None:
        payload["household_id"] = str(household_id)
    return jwt.encode(payload, secret, algorithm="HS256")


def test_decode_supabase_token_returns_user_principal() -> None:
    sub = uuid.uuid4()
    principal = decode_any_token(_supabase_token(sub), settings=_settings())

    assert isinstance(principal, Principal)
    assert principal.kind == "user"
    assert principal.profile_id == sub
    assert principal.email == "alice@example.com"
    assert principal.is_user is True
    assert principal.is_device is False
    assert principal.device_id is None


def test_decode_hub_token_returns_device_principal() -> None:
    profile_id = uuid.uuid4()
    device_id = uuid.uuid4()
    household_id = uuid.uuid4()
    principal = decode_any_token(
        _hub_token(device_id, profile_id, household_id=household_id),
        settings=_settings(),
    )

    assert principal.kind == "device"
    assert principal.profile_id == profile_id
    assert principal.device_id == device_id
    assert principal.device_name == "Test Tablet"
    assert principal.device_platform == "tablet"
    assert principal.household_id == household_id


def test_decode_any_token_rejects_invalid_token() -> None:
    with pytest.raises(TokenError):
        decode_any_token("not-a-jwt", settings=_settings())


def test_decode_any_token_rejects_wrong_secret() -> None:
    """A token signed with the wrong secret must resolve to neither kind."""

    sub = uuid.uuid4()
    bogus = jwt.encode(
        {
            "sub": str(sub),
            "aud": "authenticated",
            "iat": datetime.now(UTC),
            "exp": datetime.now(UTC) + timedelta(minutes=5),
        },
        "wrong-secret",
        algorithm="HS256",
    )
    with pytest.raises(TokenError):
        decode_any_token(bogus, settings=_settings())


def test_user_principal_public_dict_shape() -> None:
    sub = uuid.uuid4()
    p = decode_any_token(_supabase_token(sub), settings=_settings())
    public = p.to_public_dict()

    assert public["kind"] == "user"
    assert public["profile_id"] == str(sub)
    assert public["email"] == "alice@example.com"
    # Device-only fields must not leak.
    assert "device_id" not in public
    assert "device_name" not in public


def test_device_principal_public_dict_shape() -> None:
    profile_id = uuid.uuid4()
    device_id = uuid.uuid4()
    p = decode_any_token(_hub_token(device_id, profile_id), settings=_settings())
    public = p.to_public_dict()

    assert public["kind"] == "device"
    assert public["profile_id"] == str(profile_id)
    assert public["device_id"] == str(device_id)
    assert public["device_name"] == "Test Tablet"
    assert public["device_platform"] == "tablet"
    # User-only fields must not leak.
    assert "email" not in public
