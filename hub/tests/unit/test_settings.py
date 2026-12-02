"""Phase 4 batch-1 — regression matrix for the CORS settings parser.

Pins the contract that
:func:`orovi.config.settings.Settings._parse_cors_origins` accepts
all of: deny-by-default empty, the field name as an init kwarg, the
alias as an init kwarg, single-string env, comma-separated CSV env,
whitespace-only inputs, and wildcard preservation. Field-name init
only works because ``model_config.populate_by_name = True`` — without
it pydantic-settings silently dropped the kwarg to the empty default
and the test could pass against a misconfigured ``Settings``.
"""

from __future__ import annotations

import pytest

from orovi.config import Settings


def test_cors_default_is_empty_deny_by_default() -> None:
    """No env, no kwargs → empty list (corresponds to deny-all CORS).

    ``model_post_init`` only injects the localhost dev origin when the
    env resolves to ``development``; pinning ``production`` exercises
    the deny-by-default contract the test documents.
    """

    settings = Settings(
        OROVI_ENV="production",
        SUPABASE_JWT_SECRET="x" * 40,
        HUB_JWT_SECRET="y" * 40,
    )
    assert settings.cors_allowed_origins == []


@pytest.mark.parametrize(
    "single",
    ["https://app.example.com"],
)
def test_cors_field_name_kwarg_single_origin(single: str) -> None:
    """``Settings(cors_allowed_origins=[...])`` must populate (requires
    ``populate_by_name=True``); the pre-fix bug silently dropped this.

    """

    settings = Settings(cors_allowed_origins=[single])
    assert settings.cors_allowed_origins == [single]


def test_cors_alias_kwarg_single_origin() -> None:
    settings = Settings(CORS_ALLOWED_ORIGINS=["https://app.example.com"])
    assert settings.cors_allowed_origins == ["https://app.example.com"]


def test_cors_alias_kwarg_multiple_origins() -> None:
    settings = Settings(
        CORS_ALLOWED_ORIGINS=[
            "https://app.example.com",
            "https://localhost:3000",
        ]
    )
    assert settings.cors_allowed_origins == [
        "https://app.example.com",
        "https://localhost:3000",
    ]


def test_cors_string_input_is_split_on_comma() -> None:
    """When the alias or field value arrives as a string (the env-var
    path inside pydantic-settings), the validator splits on comma and
    strips whitespace.
    """

    settings = Settings(CORS_ALLOWED_ORIGINS="https://a.example.com,https://b.example.com")
    assert settings.cors_allowed_origins == [
        "https://a.example.com",
        "https://b.example.com",
    ]


def test_cors_string_input_strips_whitespace() -> None:
    settings = Settings(
        CORS_ALLOWED_ORIGINS="https://a.example.com, https://b.example.com , https://c.example.com"
    )
    assert settings.cors_allowed_origins == [
        "https://a.example.com",
        "https://b.example.com",
        "https://c.example.com",
    ]


def test_cors_empty_and_whitespace_only_string_yields_empty_list() -> None:
    """Empty / comma-only / whitespace-only must NOT crash (the pre-fix
    ``pydantic_settings.exceptions.SettingsError`` did); deny-by-default
    applies. Production env pin avoids the dev-mode localhost injection.
    """

    def _prod(origin: str) -> list[str]:
        return Settings(
            CORS_ALLOWED_ORIGINS=origin,
            OROVI_ENV="production",
            SUPABASE_JWT_SECRET="x" * 40,
            HUB_JWT_SECRET="y" * 40,
        ).cors_allowed_origins

    assert _prod("") == []
    assert _prod("   ") == []
    assert _prod(",") == []
    assert _prod(", , ,") == []


def test_cors_wildcard_is_preserved_verbatim() -> None:
    """Wildcard must come through unchanged so
    :func:`install_security_middleware` can fail-fast on the CORS spec
    violation (wildcard + credentials is forbidden).
    """

    settings = Settings(CORS_ALLOWED_ORIGINS="*")
    assert settings.cors_allowed_origins == ["*"]


def test_cors_trailing_comma_dropped() -> None:
    settings = Settings(CORS_ALLOWED_ORIGINS="https://a.example.com,")
    assert settings.cors_allowed_origins == ["https://a.example.com"]
