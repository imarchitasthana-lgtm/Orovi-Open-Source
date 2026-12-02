"""Social provider protocol (ADR-010 style: protocol + lazy wiring).

A provider turns one :class:`SocialPostPayload` into a publish call.
Two implementations ship today:

* :class:`orovi.infrastructure.social.x_api_v2_provider.XApiV2Provider`
  — X API v2 with OAuth 1.0a user-context signing (``tweet.create``).
* :class:`orovi.infrastructure.social.webhook_provider.WebhookSocialProvider`
  — Buffer / Make / n8n style endpoint that accepts a JSON payload.

The DI container resolves ``Container.social_provider`` to ``None`` when
the provider is not configured; the application service then refuses
real publishes (fail closed) while dry-run stays available.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from typing import Protocol

from pydantic import BaseModel


class SocialProviderError(RuntimeError):
    """Raised when a provider rejects or fails a publish."""


class SocialPostPayload(BaseModel):
    """One rendered, schedule-ready post handed to a provider."""

    id: str
    channel: str
    scheduled_for: datetime
    thread_position: int | None = None
    text: str


@dataclass(frozen=True)
class ProviderResult:
    """Outcome of a single publish call.

    ``external_id`` is the provider's ack (tweet id for X API v2); webhooks
    typically return none, in which case the caller keeps ``None``.
    """

    external_id: str | None = None
    error: str | None = None


class SocialProvider(Protocol):
    """A provider that can post one social payload."""

    name: str

    async def publish(
        self,
        payload: SocialPostPayload,
        *,
        previous_external_id: str | None = None,
    ) -> ProviderResult:
        """Publish ``payload``.

        ``previous_external_id`` is the ack of the prior post in the same
        thread (X API v2 replies to it via ``in_reply_to_tweet_id``).
        Raises :class:`SocialProviderError` on failure.
        """
        ...
