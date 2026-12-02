"""Webhook social provider — Buffer / Make / n8n style endpoint.

Any endpoint that accepts a JSON payload works: Buffer's API, a
Make.com or n8n webhook with your connected X/IG accounts, Zapier, etc.
The payload is deliberately plain so a non-technical operator can see
exactly what a run would send::

    {
      "post_id": "x-thread-day0-1",
      "channel": "x",
      "scheduled_for": "2026-08-24T09:00:00",
      "thread_position": 1,
      "text": "...",
      "reply_to": null
    }

``SOCIAL_WEBHOOK_TOKEN`` (optional) is sent as ``Authorization: Bearer``.
"""

from __future__ import annotations

import httpx

from orovi.infrastructure.social.social_provider import (
    ProviderResult,
    SocialPostPayload,
    SocialProviderError,
)


class WebhookSocialProvider:
    """Posts a JSON payload to a configured webhook endpoint."""

    name = "webhook"

    def __init__(
        self,
        *,
        webhook_url: str,
        token: str | None = None,
        http_client: httpx.AsyncClient,
    ) -> None:
        self._webhook_url = webhook_url
        self._token = token
        self._http_client = http_client

    async def publish(
        self,
        payload: SocialPostPayload,
        *,
        previous_external_id: str | None = None,
    ) -> ProviderResult:
        body = {
            "post_id": payload.id,
            "channel": payload.channel,
            "scheduled_for": payload.scheduled_for.isoformat(),
            "thread_position": payload.thread_position,
            "text": payload.text,
            "reply_to": previous_external_id,
        }
        headers: dict[str, str] = {"Content-Type": "application/json"}
        if self._token:
            headers["Authorization"] = f"Bearer {self._token}"

        try:
            response = await self._http_client.post(self._webhook_url, json=body, headers=headers)
        except httpx.HTTPError as exc:
            raise SocialProviderError(f"Webhook unreachable: {exc}") from exc

        if response.status_code >= 400:
            raise SocialProviderError(f"Webhook {response.status_code}: {response.text[:200]}")

        # Webhooks don't ack an external id; the caller keeps ``None`` and
        # thread chaining degrades to standalone posts downstream.
        return ProviderResult(external_id=None)
