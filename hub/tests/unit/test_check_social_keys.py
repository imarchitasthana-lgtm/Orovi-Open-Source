"""Tests for the X API key validation in ``scripts/check_social_keys.py``."""

from __future__ import annotations

from orovi.config.settings import Settings
from scripts.check_social_keys import (
    INVALID,
    MISSING,
    OK,
    WARNING,
    validate_key,
    validate_settings,
)

# Plausible-length values (X formats are ~25 / ~50 / ~50 / ~45 chars).
KEY = "A1b2C3d4E5f6G7h8I9j0K1l23"
SECRET = "Aa1Bb2Cc3Dd4Ee5Ff6Gg7Hh8Ii9Jj10Kk11Ll12Mm13Nn14Oo15Pp16Qq"
TOKEN = "Aa1Bb2Cc3Dd4Ee5Ff6Gg7Hh8Ii9Jj10Kk11Ll12Mm13Nn14Oo15Pp16Qq"
TOKEN_SECRET = "Aa1Bb2Cc3Dd4Ee5Ff6Gg7Hh8Ii9Jj10Kk11Ll12Mm13Nn14Oo15"


def _settings(**overrides: str | bool) -> Settings:
    """Build a Settings instance with X values filled in (dev defaults)."""
    base: dict[str, str | bool] = {
        "SOCIAL_X_API_KEY": KEY,
        "SOCIAL_X_API_SECRET": SECRET,
        "SOCIAL_X_ACCESS_TOKEN": TOKEN,
        "SOCIAL_X_ACCESS_TOKEN_SECRET": TOKEN_SECRET,
        "SOCIAL_ENABLED": True,
        "SOCIAL_PROVIDER": "x_api_v2",
        "SOCIAL_LAUNCH_URL": "https://orovi.app",
    }
    base.update(overrides)
    return Settings(**base)


def test_valid_key_is_ok() -> None:
    check = validate_key("SOCIAL_X_API_KEY", "label", 20, 30, KEY)
    assert check.level == OK


def test_missing_key_is_missing() -> None:
    check = validate_key("SOCIAL_X_API_KEY", "label", 20, 30, None)
    assert check.level == MISSING
    assert "not set" in check.message


def test_placeholder_key_is_invalid() -> None:
    check = validate_key("SOCIAL_X_API_KEY", "label", 20, 30, "YOUR-API-KEY-HERE")
    assert check.level == INVALID
    assert "placeholder" in check.message


def test_whitespace_key_is_invalid() -> None:
    check = validate_key("SOCIAL_X_API_KEY", "label", 20, 30, f" {KEY} ")
    assert check.level == INVALID


def test_short_key_warns_but_passes() -> None:
    check = validate_key("SOCIAL_X_API_KEY", "label", 20, 30, "short")
    assert check.level == WARNING


def test_unusual_characters_warn_but_pass() -> None:
    check = validate_key("SOCIAL_X_API_KEY", "label", 20, 30, f"{KEY}!!")
    assert check.level == WARNING


def test_validate_settings_all_green() -> None:
    checks = validate_settings(_settings())
    # Switches only surface as checks when they warn; all-green is the 4 keys.
    assert len(checks) == 4
    assert all(check.level == OK for check in checks)


def test_validate_settings_missing_keys_are_missing() -> None:
    checks = validate_settings(_settings(SOCIAL_X_API_KEY="", SOCIAL_X_ACCESS_TOKEN=""))
    levels = {check.name: check.level for check in checks}
    assert levels["SOCIAL_X_API_KEY"] == MISSING
    assert levels["SOCIAL_X_ACCESS_TOKEN"] == MISSING
    assert levels["SOCIAL_X_API_SECRET"] == OK


def test_validate_settings_switch_warnings() -> None:
    checks = validate_settings(
        _settings(
            SOCIAL_ENABLED=False,
            SOCIAL_PROVIDER="webhook",
            SOCIAL_LAUNCH_URL="",
        )
    )
    levels = {check.name: check.level for check in checks}
    assert levels["SOCIAL_ENABLED"] == WARNING
    assert levels["SOCIAL_PROVIDER"] == WARNING
    assert levels["SOCIAL_LAUNCH_URL"] == WARNING
    # The keys themselves are still valid — only the switches warn.
    assert levels["SOCIAL_X_API_KEY"] == OK
