"""Unit tests for Hub token creation/verification."""

from __future__ import annotations

import time
import uuid

import jwt
import pytest

from orovi.infrastructure.security.tokens import (
    HubTokenManager,
    TokenError,
    get_hub_token_manager,
    is_token_revoked,
    revoke_token,
)


def test_hub_token_round_trips_with_metadata() -> None:
    manager = HubTokenManager("topsecret")
    device_id = uuid.uuid4()
    profile_id = uuid.uuid4()
    household_id = uuid.uuid4()

    token = manager.create(
        device_id,
        profile_id,
        device_name="Living Room Tablet",
        device_platform="tablet",
        household_id=household_id,
    )

    claims = manager.decode(token)
    assert claims["sub"] == str(profile_id)
    assert claims["device_id"] == str(device_id)
    assert claims["device_name"] == "Living Room Tablet"
    assert claims["device_platform"] == "tablet"
    assert claims["household_id"] == str(household_id)
    assert claims["aud"] == "hub-device"


def test_hub_token_without_metadata_uses_only_required_claims() -> None:
    manager = HubTokenManager("topsecret")
    token = manager.create(uuid.uuid4(), uuid.uuid4())

    claims = manager.decode(token)
    assert "device_name" not in claims
    assert "device_platform" not in claims
    assert "household_id" not in claims


def test_hub_token_wrong_secret_raises() -> None:
    manager = HubTokenManager("correct-secret")
    token = manager.create(uuid.uuid4(), uuid.uuid4())

    with pytest.raises(TokenError):
        HubTokenManager("wrong-secret").decode(token)


def test_hub_token_wrong_audience_raises() -> None:
    """A token whose ``aud`` is not ``hub-device`` must be rejected."""

    manager = HubTokenManager("topsecret")
    device_id = uuid.uuid4()
    profile_id = uuid.uuid4()

    # Encode a Supabase-flavored token (aud = "authenticated"), then try
    # to decode it via the hub manager. Must raise TokenError.
    from datetime import UTC, datetime, timedelta

    supabase_aud_token = jwt.encode(
        {
            "sub": str(profile_id),
            "device_id": str(device_id),
            "aud": "authenticated",
            "iat": datetime.now(UTC),
            "exp": datetime.now(UTC) + timedelta(minutes=5),
        },
        "topsecret",
        algorithm="HS256",
    )
    with pytest.raises(TokenError):
        manager.decode(supabase_aud_token)


def test_hub_token_contains_jti_claim() -> None:
    manager = HubTokenManager("topsecret")
    token = manager.create(uuid.uuid4(), uuid.uuid4())

    claims = manager.decode(token)
    assert "jti" in claims
    assert isinstance(claims["jti"], str)
    assert len(claims["jti"]) == 32  # uuid4().hex


def test_revoked_token_is_rejected() -> None:
    manager = HubTokenManager("topsecret")
    device_id = uuid.uuid4()
    profile_id = uuid.uuid4()

    token = manager.create(device_id, profile_id)
    claims = manager.decode(token)
    jti = claims["jti"]

    # Revoke the token
    revoke_token(jti, float(claims["exp"]))

    # Token should now be rejected
    with pytest.raises(TokenError, match="revoked"):
        manager.decode(token)

    # is_token_revoked should return True
    assert is_token_revoked(jti)


def test_expired_blocklist_entries_are_cleaned_up() -> None:
    manager = HubTokenManager("topsecret")
    token = manager.create(uuid.uuid4(), uuid.uuid4())
    claims = manager.decode(token)
    jti = claims["jti"]

    # Revoke with past expiry
    revoke_token(jti, time.time() - 1)

    # Should be cleaned up and not considered revoked
    assert not is_token_revoked(jti)

    # Token should decode successfully
    claims = manager.decode(token)
    assert claims["jti"] == jti


def test_get_hub_token_manager_requires_hub_secret() -> None:
    # The Settings class validates HUB_JWT_SECRET in production in model_post_init.
    # Test the function directly with a mock object that has hub_jwt_secret = None.
    class MockSettings:
        hub_jwt_secret = None
        supabase_jwt_secret = "supabase-secret"

    with pytest.raises(ValueError, match="HUB_JWT_SECRET is not configured"):
        get_hub_token_manager(MockSettings())
