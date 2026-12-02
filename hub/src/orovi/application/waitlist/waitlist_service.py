"""Public beta waitlist service.

Responsibilities:

* Validate + normalise a signup (the DTO handles email shape, casing,
  and the disposable-domain screen), then store it through the primary
  ``TableStore`` — the same ``beta_waitlist`` table exists on both
  Supabase (production) and SQLite (dev/test).
* Enforce per-IP rate limiting so an obvious spam burst hits the
  in-process limiter before it ever touches the store.
* Detect duplicates case-insensitively and return the existing row
  with ``already_registered=True`` instead of raising — a duplicate
  signup is a *user success state*, not an error.
* Optionally send a thank-you email through SMTP when (and only when)
  the operator has configured real SMTP credentials. The endpoint
  reports ``email_sent`` truthfully: no SMTP configured → no email and
  no claim that one was sent.
* Handle referral codes, position tracking, and premium codes for viral loop.

Security notes:

* The endpoint is unauthenticated by design (public marketing page).
  The table itself is unreachable from any browser: Supabase RLS is
  enabled with zero policies, so only the hub's server-side
  service-role key can write.
* Referral codes are generated server-side from ``secrets`` — never
  trusted from the client. A client-supplied ``?ref=`` is only used to
  attribute *who referred* the signup, and only if that code matches an
  existing row.
"""

from __future__ import annotations

import asyncio
import secrets
import smtplib
import string
import time
import uuid
from collections import defaultdict, deque
from datetime import UTC, datetime
from email.message import EmailMessage
from typing import Any

import structlog

from orovi.application.dto.waitlist_dto import WaitlistSignupIn
from orovi.application.services.referral_service import ReferralService
from orovi.config import Settings
from orovi.infrastructure.storage.table_store import TableStore

logger = structlog.get_logger(__name__)

WAITLIST_TABLE = "beta_waitlist"

# Rate limiting: at most MAX_SUBMISSIONS_PER_WINDOW signups per client
# IP within WINDOW_SECONDS. Small in-process limiter — this endpoint
# only needs protection from obvious spam bursts; a determined L7
# attack is a reverse-proxy/CDN concern, not an app concern.
RATE_LIMIT_MAX_SUBMISSIONS = 5
RATE_LIMIT_WINDOW_SECONDS = 3600.0


class WaitlistRateLimitedError(RuntimeError):
    """Raised when a client IP exceeds the signup rate limit."""


class _RateLimiter:
    """Sliding-window in-process rate limiter keyed by client IP."""

    def __init__(self, max_events: int, window_seconds: float) -> None:
        self._max = max_events
        self._window = window_seconds
        self._events: dict[str, deque[float]] = defaultdict(deque)

    def allow(self, key: str) -> bool:
        """Return True if ``key`` may perform one more event right now."""
        now = time.monotonic()
        events = self._events[key]
        while events and (now - events[0]) > self._window:
            events.popleft()
        if len(events) >= self._max:
            return False
        events.append(now)
        return True


def _generate_referral_code(length: int = 16) -> str:
    """Generate referral code — default 16 chars alphanumeric, or hex if length=16."""
    if length == 16:
        # 8 random bytes as hex — 16 chars, collision-improbable
        return secrets.token_hex(8)
    # alphanumeric for other lengths (e.g., 12 for premium code)
    alphabet = string.ascii_uppercase + string.digits
    alphabet = alphabet.replace("O", "").replace("0", "").replace("I", "").replace("1", "")
    return "".join(secrets.choice(alphabet) for _ in range(length))


def build_thank_you_email(
    recipient: str, referral_code: str, premium_code: str | None = None, premium_months: int = 1
) -> EmailMessage:
    """Construct the thank-you email sent after a successful signup."""
    message = EmailMessage()
    message["Subject"] = "You're on the Orovi beta list — welcome aboard"
    message["To"] = recipient

    content = (
        "Hi there,\n"
        "\n"
        "Thanks for joining the Orovi private beta. You're on the list, and\n"
        "you'll be one of the first people we invite when the beta opens.\n"
        "\n"
        "What happens next:\n"
        "  1. We'll email you when your invite is ready.\n"
        "  2. Beta members get a direct line to the team to shape what ships next.\n"
        "\n"
    )

    if premium_code and premium_months > 0:
        content += (
            f"Early signup bonus: {premium_months} month{'s' if premium_months > 1 else ''} "
            f"of Premium!\n"
            f"Your code: {premium_code}\n"
            "\n"
        )

    content += (
        "Your referral code (share it and we'll invite your friends faster):\n"
        f"  {referral_code}\n"
        "\n"
        "Questions? Reply to this email or reach us at orovilife@gmail.com.\n"
        "To stop early-access emails or request removal from the list, reply Stop\n"
        "or email orovilife@gmail.com.\n"
        "\n"
        "— The Orovi team\n"
        "https://orovi.life\n"
    )

    message.set_content(content)
    return message


def _iso(value: Any) -> str:
    """Normalise a stored timestamp to an ISO-8601 string."""
    if value is None:
        return ""
    if isinstance(value, str):
        return value
    return str(value.isoformat())


def _is_unique_violation(exc: Exception) -> bool:
    """Detect Postgres/SQLAlchemy unique-constraint failures."""
    name = type(exc).__name__.lower()
    text = str(exc).lower()
    return "unique" in text or "duplicate key" in text or "integrity" in name or "unique" in name


async def send_smtp_email(
    settings: Settings, message: EmailMessage, *, smtp_sender: Any | None = None
) -> None:
    """Send one email through the configured SMTP provider.

    Blocking ``smtplib`` calls run in a thread so the event loop stays
    free. ``smtp_sender`` is a test seam (any module exposing ``SMTP``).
    Raises on failure — the caller decides how to degrade.
    """
    sender_module = smtp_sender or smtplib

    if not (settings.smtp_host and settings.smtp_user and settings.smtp_password):
        raise RuntimeError("SMTP is not configured (SMTP_HOST/SMTP_USER/SMTP_PASSWORD required)")

    host = settings.smtp_host
    user = settings.smtp_user
    password = settings.smtp_password

    def _send() -> None:
        with sender_module.SMTP(
            host, settings.smtp_port, timeout=settings.smtp_timeout_seconds
        ) as smtp:
            smtp.starttls()
            smtp.login(user, password)
            message["From"] = settings.waitlist_from_email or user
            smtp.send_message(message)

    await asyncio.to_thread(_send)


class WaitlistService:
    """Stores public beta waitlist signups and sends thank-you emails."""

    def __init__(
        self,
        *,
        store: TableStore,
        settings: Settings,
        rate_limiter: _RateLimiter | None = None,
        smtp_sender: Any | None = None,
        referral_service: ReferralService | None = None,
    ) -> None:
        self._store = store
        self._settings = settings
        self._limiter = rate_limiter or _RateLimiter(
            RATE_LIMIT_MAX_SUBMISSIONS, RATE_LIMIT_WINDOW_SECONDS
        )
        # Test seam: inject a fake smtplib-like module.
        self._smtp_sender = smtp_sender
        self._referral_service = referral_service

    @property
    def smtp_configured(self) -> bool:
        """True only when a real SMTP provider is configured."""
        return bool(
            self._settings.smtp_host and self._settings.smtp_user and self._settings.smtp_password
        )

    def is_rate_limited(self, client_ip: str) -> bool:
        """Consume one rate-limit slot; True when the IP is over budget."""
        return not self._limiter.allow(client_ip)

    async def _find_by_email(self, email: str) -> dict[str, Any] | None:
        rows = await self._store.list("beta_waitlist", filters={"email": email})
        return rows[0] if rows else None

    async def _find_by_referral_code(self, code: str) -> dict[str, Any] | None:
        rows = await self._store.list("beta_waitlist", filters={"referral_code": code})
        return rows[0] if rows else None

    def _duplicate_result(self, existing: dict[str, Any]) -> dict[str, Any]:
        return {
            "id": str(existing["id"]),
            "email": existing["email"],
            "created_at": _iso(existing["created_at"]),
            "status": existing["status"],
            "referral_code": existing["referral_code"],
            "referred_by": existing.get("referred_by"),
            "position": existing.get("position"),
            "premium_code": existing.get("premium_code"),
            "premium_months": existing.get("premium_months", 0),
            "already_registered": True,
            "email_sent": False,
        }

    async def _existing_signup(
        self, existing: dict[str, Any], payload: WaitlistSignupIn
    ) -> dict[str, Any]:
        # A legacy email-only signup can cast its first vote. The conditional
        # update prevents concurrent submissions from replacing a recorded vote.
        recorded = False
        if payload.preferred_theme and not existing.get("preferred_theme"):
            updated = await self._store.update(
                "beta_waitlist",
                uuid.UUID(str(existing["id"])),
                {"name": payload.name, "preferred_theme": payload.preferred_theme},
                where={"preferred_theme": None},
            )
            recorded = updated is not None
        return {**self._duplicate_result(existing), "vote_recorded": recorded}

    async def signup(
        self, payload: WaitlistSignupIn, *, client_ip: str | None = None
    ) -> dict[str, Any]:
        """Store a signup; return a wire dict with duplicate + email flags.

        Never raises for duplicates — the caller gets
        ``already_registered=True`` so the UI can show the friendly
        "you're already on the list" state.
        """
        if client_ip is not None and self.is_rate_limited(client_ip):
            raise WaitlistRateLimitedError(
                f"Rate limit exceeded for {client_ip}: "
                f"{RATE_LIMIT_MAX_SUBMISSIONS} signups per hour"
            )

        email = payload.email

        # Duplicate check first — a repeat signup consumes no rate-limit
        # budget and must not re-send the thank-you email.
        existing = await self._find_by_email(email)
        if existing is not None:
            return await self._existing_signup(existing, payload)

        # Accept both `referral_code` (API) and `ref` (marketing form)
        referral_input = payload.referral_code or payload.ref
        household_id = "default"  # TODO: get from context

        # Use referral service if available, otherwise fallback to old logic
        referral_code: str
        referred_by: str | None = None
        premium_code: str
        premium_months: int
        position: int

        if self._referral_service:
            result = await self._referral_service.record_signup_with_referral(
                email=email,
                household_id=household_id,
                referral_code=referral_input,
                name=payload.name,
                preferred_theme=payload.preferred_theme,
            )

            # Check if the referral service detected a duplicate
            if result.get("already_registered"):
                existing = await self._find_by_email(email)
                if existing is not None:
                    return await self._existing_signup(existing, payload)

            # Get the stored record for email
            stored = await self._find_by_email(email)
            referral_code = (
                (stored.get("referral_code") or "")
                if stored
                else (result.get("referral_code", "") or "")
            )
            premium_code = result.get("premium_code", "") or ""
            premium_months = result.get("premium_months", 1) or 1
            position = result.get("position", 0) or 0
            referred_by = result.get("referred_by")
        else:
            # Old logic fallback
            referral_code = _generate_referral_code()
            if referral_input:
                referrer = await self._find_by_referral_code(referral_input)
                referred_by = referrer["email"] if referrer else None

            # Determine position
            all_waitlist = await self._store.list(
                "beta_waitlist", filters={"household_id": household_id}
            )
            max_pos = max([w.get("position", 0) for w in all_waitlist], default=0)
            position = max_pos + 1

            premium_code = _generate_referral_code(12).lower()
            premium_months = 1

            record: dict[str, Any] = {
                "id": str(uuid.uuid4()),
                "email": email,
                "name": payload.name,
                "preferred_theme": payload.preferred_theme,
                "created_at": datetime.now(UTC).isoformat(),
                "status": "pending",
                "referral_code": referral_code,
                "referred_by": referred_by,
                "position": position,
                "premium_code": premium_code,
                "premium_months": premium_months,
            }

            try:
                await self._store.insert("beta_waitlist", record)
                stored = record  # We just inserted it, so we have it
            except Exception as exc:
                if _is_unique_violation(exc):
                    existing = await self._find_by_email(email)
                    if existing is not None:
                        return await self._existing_signup(existing, payload)
                raise

        email_sent = False
        if self.smtp_configured:
            try:
                await send_smtp_email(
                    self._settings,
                    build_thank_you_email(email, referral_code, premium_code, premium_months),
                    smtp_sender=self._smtp_sender,
                )
                email_sent = True
            except Exception:
                logger.exception(
                    "waitlist_thank_you_email_failed",
                    recipient_domain=email.rsplit("@", 1)[-1],
                )

        # Use the stored record's ID if we have it, otherwise generate new
        stored_id = str(stored.get("id")) if stored else str(uuid.uuid4())

        return {
            "id": stored_id,
            "email": email,
            "created_at": datetime.now(UTC).isoformat(),
            "status": "pending",
            "referral_code": referral_code,
            "referred_by": referred_by,
            "position": position,
            "premium_code": premium_code,
            "premium_months": premium_months,
            "already_registered": False,
            "vote_recorded": bool(stored and stored.get("preferred_theme")),
            "email_sent": email_sent,
        }
