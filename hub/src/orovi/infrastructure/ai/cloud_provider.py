"""Cloud chat adapter. Credentials stay on the backend; allowed context
is sent to the configured OpenAI-compatible provider.
"""

from __future__ import annotations

import asyncio
import json
import random
from collections.abc import AsyncGenerator, AsyncIterator
from contextlib import aclosing
from datetime import UTC, datetime
from typing import Any
from urllib.parse import urlparse

import httpx

from orovi.infrastructure.ai.ai_types import (
    AIConfigError,
    AIHealthStatus,
    AIInvalidResponseError,
    AITimeoutError,
    AIUnavailableError,
    ChatMessage,
    ChatRequest,
    ChatResponse,
    ChatStreamChunk,
    ModelInfo,
)
from orovi.infrastructure.ai.resilience import ProviderGuard


class OpenAICompatibleProvider:
    """A small provider adapter for OpenAI-compatible chat APIs.

    The API key is held by the hub and is never returned to the browser.
    ``base_url`` should include the provider's ``/v1`` prefix when the
    provider requires one.
    """

    def __init__(
        self,
        *,
        base_url: str,
        api_key: str | None,
        default_model: str,
        request_timeout: float = 60.0,
        client: httpx.AsyncClient | None = None,
        max_tokens_limit: int | None = None,
    ) -> None:
        self._base_url = base_url.rstrip("/")
        self._api_key = (api_key or "").strip()
        self._default_model = _strip_cloud_prefix(default_model)
        self._request_timeout = request_timeout
        self._http_timeout = httpx.Timeout(
            request_timeout, connect=min(5.0, request_timeout), pool=min(1.0, request_timeout)
        )
        self._max_tokens_limit = max_tokens_limit
        self._owns_client = client is None
        self._guard = ProviderGuard()
        self._client = client or httpx.AsyncClient(
            base_url=self._base_url,
            limits=httpx.Limits(max_connections=4, max_keepalive_connections=4),
            timeout=self._http_timeout,
        )

    async def aclose(self) -> None:
        if self._owns_client:
            await self._client.aclose()

    def _require_configured(self) -> None:
        if not self._api_key or not self._default_model:
            raise AIConfigError("Cloud AI is not configured on this hub")

    def _headers(self) -> dict[str, str]:
        self._require_configured()
        return {
            "Authorization": f"Bearer {self._api_key}",
            "Content-Type": "application/json",
        }

    async def chat(self, request: ChatRequest) -> ChatResponse:
        async with self._guard.call():
            return await self._with_retry(request)

    async def _with_retry(self, request: ChatRequest) -> ChatResponse:
        """Retry with exponential backoff on transient failures.

        Each attempt has its own timeout (self._request_timeout).
        """
        max_attempts = 3
        base_delay = 0.5
        for attempt in range(max_attempts):
            try:
                async with asyncio.timeout(self._request_timeout):
                    return await self._chat(request)
            except (TimeoutError, httpx.TimeoutException, AITimeoutError) as exc:
                if attempt == max_attempts - 1:
                    raise AITimeoutError("Cloud AI request timed out after retries") from exc
            except httpx.HTTPStatusError as exc:
                if exc.response.status_code >= 500 or exc.response.status_code == 429:
                    if attempt == max_attempts - 1:
                        raise AIUnavailableError(
                            f"Cloud AI provider error ({exc.response.status_code}) after retries"
                        ) from exc
                else:
                    raise AIUnavailableError(
                        f"Cloud AI provider error ({exc.response.status_code})"
                    ) from exc
            except httpx.HTTPError as exc:
                if attempt == max_attempts - 1:
                    raise AIUnavailableError(
                        "Cloud AI provider could not be reached after retries"
                    ) from exc
            except AIInvalidResponseError:
                # Don't retry on invalid response - it's a provider bug
                raise
            # Exponential backoff with jitter
            delay = base_delay * (2**attempt) + random.uniform(0, 0.1)
            await asyncio.sleep(delay)
        raise AITimeoutError("Cloud AI request failed after all retries")

    async def _chat(self, request: ChatRequest) -> ChatResponse:
        """Send a non-streaming request without logging prompt content."""

        model = _strip_cloud_prefix(request.model) or self._default_model
        payload = {
            "model": model,
            "messages": [{"role": m.role, "content": m.content} for m in request.messages],
            "temperature": request.temperature,
            "max_tokens": min(request.max_tokens, self._max_tokens_limit)
            if self._max_tokens_limit is not None
            else request.max_tokens,
            "stream": False,
        }
        thinking_kwargs = _nvidia_thinking_payload(self._base_url, model)
        if thinking_kwargs is not None:
            payload["chat_template_kwargs"] = thinking_kwargs
        try:
            response = await self._client.post(
                f"{self._base_url}/chat/completions",
                headers=self._headers(),
                json=payload,
                timeout=self._http_timeout,
            )
        except httpx.TimeoutException as exc:
            raise AITimeoutError("Cloud AI request timed out") from exc
        except httpx.HTTPError as exc:
            raise AIUnavailableError("Cloud AI provider could not be reached") from exc
        data = self._parse_response(response)
        try:
            choice = data["choices"][0]
            message = choice["message"]
            if not isinstance(message, dict):
                raise TypeError("Invalid message")
            content = message.get("content") or ""
            if not isinstance(content, str):
                raise TypeError("Invalid content")
        except (KeyError, IndexError, TypeError) as exc:
            raise AIInvalidResponseError("Cloud AI returned an unexpected response") from exc
        usage = data.get("usage") or {}
        if not isinstance(usage, dict):
            raise AIInvalidResponseError("Cloud AI returned invalid usage data")
        return ChatResponse(
            model=str(data.get("model") or model),
            message=ChatMessage(role="assistant", content=content),
            prompt_eval_count=_maybe_int(usage.get("prompt_tokens")),
            eval_count=_maybe_int(usage.get("completion_tokens")),
        )

    async def stream_chat(self, request: ChatRequest) -> AsyncIterator[ChatStreamChunk]:
        async with self._guard.call():
            try:
                async with asyncio.timeout(self._request_timeout):
                    async with aclosing(self._stream_chat(request)) as chunks:
                        async for chunk in chunks:
                            yield chunk
            except TimeoutError as exc:
                raise AITimeoutError("Cloud AI stream timed out") from exc

    async def _stream_chat(self, request: ChatRequest) -> AsyncGenerator[ChatStreamChunk, None]:
        """Yield SSE deltas and one terminal response."""

        model = _strip_cloud_prefix(request.model) or self._default_model
        payload = {
            "model": model,
            "messages": [{"role": m.role, "content": m.content} for m in request.messages],
            "temperature": request.temperature,
            "max_tokens": min(request.max_tokens, self._max_tokens_limit)
            if self._max_tokens_limit is not None
            else request.max_tokens,
            "stream": True,
        }
        thinking_kwargs = _nvidia_thinking_payload(self._base_url, model)
        if thinking_kwargs is not None:
            payload["chat_template_kwargs"] = thinking_kwargs
        try:
            response_cm = self._client.stream(
                "POST",
                f"{self._base_url}/chat/completions",
                headers=self._headers(),
                json=payload,
                timeout=self._http_timeout,
            )
            async with response_cm as response:
                self._check_status(response)
                content_parts: list[str] = []
                prompt_tokens: int | None = None
                completion_tokens: int | None = None
                response_model = model
                saw_done = False
                async for raw_line in response.aiter_lines():
                    if not raw_line or not raw_line.startswith("data:"):
                        continue
                    value = raw_line[5:].strip()
                    if value == "[DONE]":
                        saw_done = True
                        break
                    try:
                        event = json.loads(value)
                    except json.JSONDecodeError as exc:
                        raise AIInvalidResponseError(
                            "Cloud AI returned invalid stream data"
                        ) from exc
                    if not isinstance(event, dict):
                        raise AIInvalidResponseError("Cloud AI returned invalid stream data")
                    if event.get("error"):
                        raise AIUnavailableError("Cloud AI could not complete the response")
                    response_model = str(event.get("model") or response_model)
                    choices = event.get("choices") or []
                    if not isinstance(choices, list):
                        raise AIInvalidResponseError("Cloud AI returned invalid stream choices")
                    if choices:
                        if not isinstance(choices[0], dict):
                            raise AIInvalidResponseError("Cloud AI returned invalid stream choices")
                        if choices[0].get("finish_reason") == "error":
                            raise AIUnavailableError("Cloud AI could not complete the response")
                        delta = choices[0].get("delta") or {}
                        if not isinstance(delta, dict):
                            raise AIInvalidResponseError("Cloud AI returned invalid stream content")
                        text = delta.get("content") or ""
                        if not isinstance(text, str):
                            raise AIInvalidResponseError("Cloud AI returned invalid stream content")
                        if text:
                            content_parts.append(text)
                            yield ChatStreamChunk(done=False, delta=text)
                    usage = event.get("usage") or {}
                    if not isinstance(usage, dict):
                        raise AIInvalidResponseError("Cloud AI returned invalid usage data")
                    prompt_tokens = _maybe_int(usage.get("prompt_tokens")) or prompt_tokens
                    completion_tokens = (
                        _maybe_int(usage.get("completion_tokens")) or completion_tokens
                    )
                if not saw_done:
                    raise AIInvalidResponseError("Cloud AI stream ended without a done marker")
                yield ChatStreamChunk(
                    done=True,
                    response=ChatResponse(
                        model=response_model,
                        message=ChatMessage(role="assistant", content="".join(content_parts)),
                        prompt_eval_count=prompt_tokens,
                        eval_count=completion_tokens,
                    ),
                )
        except httpx.TimeoutException as exc:
            raise AITimeoutError("Cloud AI stream timed out") from exc
        except httpx.HTTPError as exc:
            raise AIUnavailableError("Cloud AI provider could not be reached") from exc

    async def list_models(self) -> list[ModelInfo]:
        """Return the configured default model without exposing credentials."""

        self._require_configured()
        return [ModelInfo(name=f"cloud:{self._default_model}", family="cloud")]

    async def health(self) -> AIHealthStatus:
        """Report configuration readiness without making a billing call."""

        configured = bool(self._api_key and self._default_model)
        return AIHealthStatus(
            reachable=configured,
            active_model=f"cloud:{self._default_model}" if configured else None,
            models_available=[f"cloud:{self._default_model}"] if configured else [],
            # The health cache owns the authoritative timestamp; this is
            # only the provider boundary's best-effort snapshot.
            last_checked_at=datetime.now(UTC),
            error=None if configured else "Cloud AI is not configured",
        )

    @staticmethod
    def _check_status(response: httpx.Response) -> None:
        if response.status_code == 429:
            raise AIUnavailableError("AI is busy right now. Please try again shortly.")
        if response.status_code >= 500:
            raise AIUnavailableError("Cloud AI provider returned a server error")
        if response.status_code in {401, 403}:
            raise AIConfigError("Cloud AI credentials were rejected")
        if response.status_code >= 400:
            raise AIInvalidResponseError("Cloud AI rejected the request")

    @staticmethod
    def _parse_response(response: httpx.Response) -> dict[str, Any]:
        OpenAICompatibleProvider._check_status(response)
        try:
            data = response.json()
        except ValueError as exc:
            raise AIInvalidResponseError("Cloud AI returned invalid JSON") from exc
        if not isinstance(data, dict):
            raise AIInvalidResponseError("Cloud AI returned an invalid response shape")
        return data


def _strip_cloud_prefix(model: str) -> str:
    return model.removeprefix("cloud:").strip()


def _maybe_int(value: object) -> int | None:
    if isinstance(value, bool) or value is None:
        return None
    if isinstance(value, (int, float, str, bytes)):
        try:
            return int(value)
        except (TypeError, ValueError):
            return None
    return None


def _nvidia_thinking_payload(base_url: str, model: str) -> dict[str, bool] | None:
    """Keep these NVIDIA chat models within the visible response budget."""
    if urlparse(base_url).hostname != "integrate.api.nvidia.com":
        return None
    if model not in {
        "nvidia/nemotron-3-super-120b-a12b",
        "nvidia/nemotron-3.5-super-vl-120b-a12b",
    }:
        return None
    return {"enable_thinking": False}
