"""Validate the X API v2 keys in ``hub/.env`` before the first live post.

Local checks need no network and exit non-zero if any key is missing or
placeholder-shaped. ``--live-verify`` additionally signs a read-only
``GET /2/users/me`` request (OAuth 1.0a) to prove the four values work
together — it posts nothing and costs one paid read (~$0.005).

Usage (from ``hub/``):

    .venv/bin/python -m scripts.check_social_keys
    .venv/bin/python -m scripts.check_social_keys --live-verify
    .venv/bin/python -m scripts.check_social_keys --json

Exit codes: 0 = ready to post, 1 = local validation failed,
2 = live verification failed.
"""

from __future__ import annotations

import argparse
import json
import secrets
import sys
import time
from dataclasses import asdict, dataclass
from pathlib import Path

import httpx

# Allow ``python hub/scripts/check_social_keys.py`` from anywhere by
# putting the hub root on the path; the ``.env`` check below then gives
# a friendly hint instead of a ModuleNotFoundError when run from the
# wrong directory.
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from orovi.config import get_settings
from orovi.config.settings import Settings
from orovi.infrastructure.social.x_api_v2_provider import build_oauth_header

# (env name, human label, expected min length, expected max length)
X_KEYS: tuple[tuple[str, str, int, int], ...] = (
    ("SOCIAL_X_API_KEY", "API Key (app identity)", 20, 30),
    ("SOCIAL_X_API_SECRET", "API Secret (app signing)", 35, 60),
    ("SOCIAL_X_ACCESS_TOKEN", "Access Token (account identity)", 40, 60),
    ("SOCIAL_X_ACCESS_TOKEN_SECRET", "Access Token Secret (account signing)", 35, 60),
)

# Substrings that mean "the real value was never pasted".
PLACEHOLDER_TOKENS = ("xxx", "your-", "changeme", "paste", "example", "<", ">")

USERS_ME_ENDPOINT = "https://api.x.com/2/users/me"

OK = "ok"
WARNING = "warning"
INVALID = "invalid"
MISSING = "missing"

_LEVEL_ICONS = {OK: "  OK", WARNING: " WARN", INVALID: " FAIL", MISSING: " MISS"}

# Characters real X credentials are made of (alphanumerics dominate;
# base64-style +/= and separators appear in some formats).
_ALLOWED_CHARS = frozenset(
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-+/="
)


@dataclass
class Check:
    """One validation result."""

    name: str
    label: str
    level: str
    message: str


def validate_key(
    name: str,
    label: str,
    min_len: int,
    max_len: int,
    value: str | None,
) -> Check:
    """Validate one key value; never raises, always returns a Check."""
    if not value:
        return Check(name, label, MISSING, "not set in hub/.env")
    if value != value.strip():
        return Check(name, label, INVALID, "contains leading/trailing whitespace")
    if any(ord(char) < 32 for char in value):
        return Check(name, label, INVALID, "contains control characters — re-paste the value")
    lowered = value.lower()
    if any(token in lowered for token in PLACEHOLDER_TOKENS):
        return Check(name, label, INVALID, "looks like a placeholder — paste the real value")
    if not (min_len <= len(value) <= max_len):
        return Check(
            name,
            label,
            WARNING,
            f"unusual length {len(value)} (expected ~{min_len}-{max_len})",
        )
    unusual = sorted(set(value) - _ALLOWED_CHARS)
    if unusual:
        return Check(name, label, WARNING, f"unusual characters: {''.join(unusual)}")
    return Check(name, label, OK, "looks valid")


def validate_settings(settings: Settings) -> list[Check]:
    """Run every local check against the loaded settings."""
    values: dict[str, str | None] = {
        "SOCIAL_X_API_KEY": settings.social_x_api_key,
        "SOCIAL_X_API_SECRET": settings.social_x_api_secret,
        "SOCIAL_X_ACCESS_TOKEN": settings.social_x_access_token,
        "SOCIAL_X_ACCESS_TOKEN_SECRET": settings.social_x_access_token_secret,
    }
    checks = [
        validate_key(name, label, min_len, max_len, values[name])
        for name, label, min_len, max_len in X_KEYS
    ]
    if not settings.social_enabled:
        checks.append(
            Check(
                "SOCIAL_ENABLED",
                "Publish switch",
                WARNING,
                "not true — dry runs still work; set SOCIAL_ENABLED=true to post",
            )
        )
    if settings.social_provider != "x_api_v2":
        checks.append(
            Check(
                "SOCIAL_PROVIDER",
                "Provider",
                WARNING,
                f"is {settings.social_provider!r}, not 'x_api_v2' — the X keys won't be used",
            )
        )
    if not settings.social_launch_url:
        checks.append(
            Check(
                "SOCIAL_LAUNCH_URL",
                "Landing URL",
                WARNING,
                "unset — posts will contain the literal '[url]'",
            )
        )
    return checks


def _oauth_params(api_key: str, access_token: str) -> dict[str, str]:
    return {
        "oauth_consumer_key": api_key,
        "oauth_nonce": secrets.token_hex(16),
        "oauth_signature_method": "HMAC-SHA1",
        "oauth_timestamp": str(int(time.time())),
        "oauth_token": access_token,
        "oauth_version": "1.0",
    }


def live_verify(settings: Settings) -> tuple[bool, str]:
    """Prove the four keys work with a signed, read-only request.

    Returns ``(ok, message)``. No posts are made; a successful call
    costs one paid read on pay-per-use plans (~$0.005).
    """
    api_key = settings.social_x_api_key or ""
    api_secret = settings.social_x_api_secret or ""
    access_token = settings.social_x_access_token or ""
    access_token_secret = settings.social_x_access_token_secret or ""

    header = build_oauth_header(
        method="GET",
        base_url=USERS_ME_ENDPOINT,
        oauth_params=_oauth_params(api_key, access_token),
        consumer_secret=api_secret,
        token_secret=access_token_secret,
    )
    try:
        response = httpx.get(USERS_ME_ENDPOINT, headers={"Authorization": header}, timeout=30)
    except httpx.HTTPError as exc:
        return False, f"network error: {exc}"
    if response.status_code == 200:
        handle = (response.json().get("data") or {}).get("username", "?")
        return True, f"authenticated as @{handle} — keys are valid (no posts made)"
    if response.status_code == 401:
        return False, "401: invalid or expired credentials — re-copy the four values"
    if response.status_code == 403:
        return (
            False,
            "403: insufficient permissions — set the app to Read and Write, "
            "then regenerate the access token",
        )
    if response.status_code == 429:
        return False, "429: out of credits / rate limited — add credits in the Developer Console"
    return False, f"{response.status_code}: {response.text[:200]}"


def _print_human(checks: list[Check], verdict: str, live: tuple[bool, str] | None) -> None:
    print("Orovi — X API v2 key check")
    print("-" * 72)
    for check in checks:
        icon = _LEVEL_ICONS[check.level]
        print(f"{icon}  {check.name:<28} {check.label:<32} {check.message}")
    print("-" * 72)
    print(f"verdict: {verdict}")
    if live:
        status = "PASS" if live[0] else "FAIL"
        print(f"live verify: {status} — {live[1]}")
    elif verdict != "invalid":
        print("hint: run with --live-verify to prove the keys against the X API (read-only)")


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Validate the X API v2 keys in hub/.env (no network unless --live-verify)."
    )
    parser.add_argument(
        "--live-verify",
        action="store_true",
        help="Sign a read-only GET /2/users/me to prove the keys work (posts nothing).",
    )
    parser.add_argument(
        "--json",
        action="store_true",
        help="Emit machine-readable JSON instead of the human table.",
    )
    args = parser.parse_args()

    # The Settings loader reads ``.env`` from the working directory; a
    # wrong cwd would silently produce "all keys missing" instead of a
    # useful error. Fail fast with the fix.
    if not Path(".env").is_file():
        print(
            "error: hub/.env not found in the current directory — "
            "run this from hub/ (cd Orovi/Orovi/hub)",
            file=sys.stderr,
        )
        return 1

    settings = get_settings()
    checks = validate_settings(settings)
    local_ok = not any(check.level in (INVALID, MISSING) for check in checks)
    verdict = "ok" if local_ok else "invalid"
    if local_ok and any(check.level == WARNING for check in checks):
        verdict = "warning"

    live: tuple[bool, str] | None = None
    if args.live_verify:
        if not local_ok:
            live = (False, "local validation failed — fix the keys before live verification")
        else:
            live = live_verify(settings)
            if not live[0]:
                verdict = "invalid"

    if args.json:
        payload: dict[str, object] = {
            "checks": [asdict(check) for check in checks],
            "verdict": verdict,
        }
        if live:
            payload["live"] = {"ok": live[0], "message": live[1]}
        print(json.dumps(payload, indent=2))
    else:
        _print_human(checks, verdict, live)

    if not local_ok:
        return 1
    if live is not None and not live[0]:
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
