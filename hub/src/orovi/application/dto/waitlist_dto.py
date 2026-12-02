"""Pydantic DTOs for the public beta waitlist surface.

* ``WaitlistSignupIn`` — what a visitor submits from ``/beta-signup``.
* ``WaitlistEntryOut`` — the wire shape returned after a successful
  signup.

Email validation is deliberately dependency-free (no ``email-validator``
extra): a pragmatic RFC-lite pattern plus length caps, with the DB-level
CHECK constraint on Supabase as the final backstop. Perfect RFC 5322
conformance buys nothing here — every address that matters to a
waitlist fits this shape.
"""

from __future__ import annotations

import re
from typing import Any, Literal

from pydantic import BaseModel, Field, field_validator, model_validator

WaitlistTheme = Literal["charcoal_sage", "ivory_forest", "midnight_lavender"]

WaitlistStatus = Literal["pending", "invited", "active", "unsubscribed"]

# RFC-lite: local@domain.tld — local part allows the common atom chars,
# domain requires at least one dot and only host-appropriate chars.
_EMAIL_RE = re.compile(
    r"^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+"
    r"@"
    r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?"
    r"(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$"
)

# Cheap throwaway-domain screen. Not bulletproof — the point is to stop
# obvious spam, not to defeat a determined adversary (rate limiting and
# the DB constraint do the heavy lifting).
DISPOSABLE_DOMAIN_BLOCKLIST: frozenset[str] = frozenset(
    {
        "mailinator.com",
        "10minutemail.com",
        "tempmail.com",
        "temp-mail.org",
        "guerrillamail.com",
        "yopmail.com",
        "throwawaymail.com",
        "sharklasers.com",
        "getnada.com",
        "dispostable.com",
        "maildrop.cc",
    }
)


def validate_waitlist_email(value: str) -> str:
    """Normalise + validate a waitlist email; raises ValueError if bad.

    Lowercasing mirrors the ``citext`` column on Supabase: the same
    address typed with different casing is the same waitlist row (and
    the same duplicate).
    """
    normalised = value.strip().lower()
    if not normalised:
        raise ValueError("Email is required")
    if len(normalised) > 254:
        raise ValueError("Email must be 254 characters or fewer")
    if not _EMAIL_RE.match(normalised):
        raise ValueError("Must be a valid email address")
    domain = normalised.rsplit("@", 1)[-1]
    if domain in DISPOSABLE_DOMAIN_BLOCKLIST:
        raise ValueError("Disposable email providers are not accepted")
    return normalised


class WaitlistSignupIn(BaseModel):
    """A public signup, with an optional name and colour vote."""

    email: str = Field(min_length=3, max_length=254)
    name: str | None = Field(default=None, min_length=1, max_length=80)
    preferred_theme: WaitlistTheme | None = None
    # Optional referral attribution: the ?ref= query param captured by
    # the signup page and forwarded verbatim. Only attributed when it
    # matches an existing row's referral_code server-side.
    referral_code: str | None = Field(default=None, max_length=64)
    # Frontend compatibility: `ref` is used by the marketing page form
    ref: str | None = Field(default=None, max_length=64)
    # Honeypot field — bots fill it, real browsers leave it empty
    website: str | None = Field(default=None, max_length=0)

    @field_validator("name", mode="before")
    @classmethod
    def _strip_name(cls, value: Any) -> Any:
        return value.strip() if isinstance(value, str) else value

    @model_validator(mode="after")
    def _require_vote_pair(self) -> Any:
        if (self.name is None) != (self.preferred_theme is None):
            raise ValueError("Provide both your name and a colour choice")
        return self

    @field_validator("email")
    @classmethod
    def _normalise_email(cls, value: str) -> str:
        return validate_waitlist_email(value)

    @field_validator("referral_code")
    @classmethod
    def _strip_referral(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None


class WaitlistEntryOut(BaseModel):
    """A stored waitlist entry, as seen by the signup endpoint."""

    id: str
    email: str
    created_at: str
    status: WaitlistStatus
    referral_code: str
    referred_by: str | None = None
    position: int = 0
    premium_code: str | None = None
    premium_months: int = 0
    already_registered: bool = False
    email_sent: bool = False
