"""X (Twitter) API v2 provider — OAuth 1.0a user-context posting.

Posts go to ``POST https://api.x.com/2/tweets`` signed with the
``tweet.create`` OAuth 1.0a user context:

* ``SOCIAL_X_API_KEY`` / ``SOCIAL_X_API_SECRET`` — app consumer key/secret.
* ``SOCIAL_X_ACCESS_TOKEN`` / ``SOCIAL_X_ACCESS_TOKEN_SECRET`` — user token.

Thread continuation uses ``reply.in_reply_to_tweet_id`` chained from the
previous post's tweet id. Signing follows RFC 5849 §3.4.1 (HMAC-SHA1);
the JSON body carries no form parameters, so only OAuth params enter the
signature base string.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import secrets
import time
from typing import Any
from urllib.parse import quote, urlencode

import httpx

from orovi.infrastructure.social.social_provider import (
    ProviderResult,
    SocialPostPayload,
    SocialProviderError,
)

X_API_V2_TWEETS_ENDPOINT = "https://api.x.com/2/tweets"


def _percent_encode(value: str) -> str:
    """RFC 3986 percent-encoding with the OAuth 1.0a safe set."""
    return quote(value, safe="~-._")


def build_signature_base_string(
    method: str,
    base_url: str,
    params: dict[str, str],
) -> str:
    """RFC 5849 §3.4.1 signature base string.

    ``params`` must already be the merged, percent-encoded parameter set
    (OAuth params + query params). Ordering and double-encoding follow the
    spec: sort by key (byte order), join ``k=v`` with ``&``, then
    percent-encode the whole string.
    """
    # ``urlencode`` passes (value, safe, encoding, errors) to ``quote_via``;
    # our encoder is safe-set-fixed so the extra args are ignored.
    normalized = urlencode(
        sorted(params.items()), quote_via=lambda value, *_: _percent_encode(value)
    )
    return "&".join([method.upper(), _percent_encode(base_url), _percent_encode(normalized)])


def sign_oauth_request(
    *,
    method: str,
    base_url: str,
    oauth_params: dict[str, str],
    consumer_secret: str,
    token_secret: str,
    query_params: dict[str, str] | None = None,
) -> str:
    """Compute the OAuth 1.0a HMAC-SHA1 signature (RFC 5849 §3.4.2)."""
    params = dict(oauth_params)
    if query_params:
        params.update(query_params)
    base_string = build_signature_base_string(method, base_url, params)
    signing_key = f"{_percent_encode(consumer_secret)}&{_percent_encode(token_secret)}"
    digest = hmac.new(
        signing_key.encode("ascii"), base_string.encode("ascii"), hashlib.sha1
    ).digest()
    return base64.b64encode(digest).decode("ascii")


def _build_authorization_header(oauth_params: dict[str, str]) -> str:
    """Serialize OAuth params into the ``Authorization: OAuth ...`` header."""
    encoded = ", ".join(
        f'{_percent_encode(key)}="{_percent_encode(value)}"'
        for key, value in sorted(oauth_params.items())
    )
    return f"OAuth {encoded}"


def build_oauth_header(
    *,
    method: str,
    base_url: str,
    oauth_params: dict[str, str],
    consumer_secret: str,
    token_secret: str,
    query_params: dict[str, str] | None = None,
) -> str:
    """Return the ready-to-send ``Authorization: OAuth ...`` header.

    Composes :func:`sign_oauth_request` with header serialization so
    callers — the provider itself and external tools like
    ``scripts/check_social_keys.py`` — get a signed header without
    touching signature internals. ``oauth_params`` must contain every
    OAuth parameter except ``oauth_signature`` (added here).
    """
    params = dict(oauth_params)
    signature = sign_oauth_request(
        method=method,
        base_url=base_url,
        oauth_params=params,
        consumer_secret=consumer_secret,
        token_secret=token_secret,
        query_params=query_params,
    )
    params["oauth_signature"] = signature
    return _build_authorization_header(params)


class XApiV2Provider:
    """X API v2 provider (``tweet.create``, OAuth 1.0a user context)."""

    name = "x_api_v2"

    def __init__(
        self,
        *,
        api_key: str,
        api_secret: str,
        access_token: str,
        access_token_secret: str,
        http_client: httpx.AsyncClient,
        endpoint: str = X_API_V2_TWEETS_ENDPOINT,
    ) -> None:
        self._api_key = api_key
        self._api_secret = api_secret
        self._access_token = access_token
        self._access_token_secret = access_token_secret
        self._http_client = http_client
        self._endpoint = endpoint

    def _oauth_params(self) -> dict[str, str]:
        return {
            "oauth_consumer_key": self._api_key,
            "oauth_nonce": secrets.token_hex(16),
            "oauth_signature_method": "HMAC-SHA1",
            "oauth_timestamp": str(int(time.time())),
            "oauth_token": self._access_token,
            "oauth_version": "1.0",
        }

    async def publish(
        self,
        payload: SocialPostPayload,
        *,
        previous_external_id: str | None = None,
    ) -> ProviderResult:
        body: dict[str, Any] = {"text": payload.text}
        if previous_external_id:
            body["reply"] = {"in_reply_to_tweet_id": previous_external_id}

        oauth_params = self._oauth_params()
        header = build_oauth_header(
            method="POST",
            base_url=self._endpoint,
            oauth_params=oauth_params,
            consumer_secret=self._api_secret,
            token_secret=self._access_token_secret,
        )

        try:
            response = await self._http_client.post(
                self._endpoint,
                json=body,
                headers={"Authorization": header},
            )
        except httpx.HTTPError as exc:
            raise SocialProviderError(f"X API unreachable: {exc}") from exc

        if response.status_code >= 400:
            raise SocialProviderError(
                f"X API {response.status_code}: {_extract_x_error(response.text)}"
            )

        data = response.json()
        tweet_id = (data.get("data") or {}).get("id")
        return ProviderResult(external_id=tweet_id)


def _extract_x_error(body: str) -> str:
    """Pull a readable message from X's error envelope, else the raw body."""
    import json

    try:
        parsed = json.loads(body)
        errors = parsed.get("errors") or []
        if errors:
            return "; ".join(str(e.get("message", e)) for e in errors)
    except (ValueError, TypeError):
        pass
    return body[:200]
