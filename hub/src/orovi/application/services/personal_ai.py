"""Account-owned AI credentials; fixed endpoints, encrypted storage, no shared key cache."""

from __future__ import annotations

import re
import uuid
from datetime import UTC, datetime
from typing import Any, Literal

from cryptography.fernet import Fernet, InvalidToken
from fastapi import HTTPException
from pydantic import BaseModel, Field, SecretStr

from orovi.infrastructure.ai.ai_types import ChatMessage, ChatRequest
from orovi.infrastructure.ai.cloud_provider import OpenAICompatibleProvider

PROVIDERS = {
    "openrouter": "https://openrouter.ai/api/v1",
    "nvidia": "https://integrate.api.nvidia.com/v1",
    "groq": "https://api.groq.com/openai/v1",
}


class PersonalAIInput(BaseModel):
    provider: Literal["openrouter", "nvidia", "groq"]
    model: str = Field(min_length=1, max_length=200)
    api_key: SecretStr | None = None
    enabled: bool = True
    max_tokens: int = Field(default=1024, ge=64, le=8192)
    revision: int = Field(default=0, ge=0)
    model_config = {"extra": "forbid"}


class PersonalAI:
    def __init__(self, container: Any) -> None:
        self.container = container
        self.store = container.primary_store

    @staticmethod
    def identity(owner: Any) -> Any:
        return uuid.uuid5(uuid.UUID(str(owner)), "personal-ai-key")

    def cipher(self) -> Any:
        try:
            return Fernet((self.container.settings.ai_key_encryption_key or "").encode())
        except (ValueError, TypeError):
            raise HTTPException(
                503, "Personal API keys are not configured on this server."
            ) from None

    async def row(self, owner: Any) -> Any:
        row = await self.store.get("product_records", self.identity(owner))
        if row and (str(row["profile_id"]) != str(owner) or row["kind"] != "ai_credentials"):
            raise HTTPException(409, "Credential record is unavailable.")
        return row

    async def status(self, owner: Any) -> Any:
        row = await self.row(owner)
        payload = row["payload"] if row else {}
        try:
            self.cipher()
            available = not self.container.settings.ai_disabled
        except HTTPException:
            available = False
        return {
            "available": available,
            "configured": bool(payload.get("key")),
            "enabled": bool(payload.get("key") and payload.get("enabled")),
            "provider": payload.get("provider"),
            "model": payload.get("model"),
            "max_tokens": payload.get("max_tokens", 1024),
            "verified_at": payload.get("verified_at"),
            "revision": row["sync_version"] if row else 0,
        }

    async def save(self, owner: Any, body: Any) -> Any:
        cipher = self.cipher()
        row = await self.row(owner)
        if body.revision != (row["sync_version"] if row else 0):
            raise HTTPException(409, "Your AI settings changed. Reload before saving.")
        model = body.model.strip().removeprefix("cloud:")
        if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._:/-]{0,199}", model):
            raise HTTPException(422, "Enter the provider's model identifier.")
        old = row["payload"] if row else {}
        secret = body.api_key.get_secret_value().strip() if body.api_key else ""
        if secret and (not 8 <= len(secret) <= 4096 or any(c.isspace() for c in secret)):
            raise HTTPException(422, "Enter a valid API key without spaces.")
        if not secret and (not old.get("key") or old.get("provider") != body.provider):
            raise HTTPException(422, "Enter a key for the selected provider.")
        payload = {
            "provider": body.provider,
            "model": model,
            "enabled": body.enabled,
            "max_tokens": body.max_tokens,
            "key": cipher.encrypt(secret.encode()).decode() if secret else old["key"],
            "verified_at": old.get("verified_at")
            if not secret and old.get("model") == model
            else None,
        }
        if row:
            saved = await self.store.update(
                "product_records",
                self.identity(owner),
                {"payload": payload},
                where={"profile_id": owner, "sync_version": body.revision},
            )
            if not saved:
                raise HTTPException(409, "Your AI settings changed. Reload before saving.")
        else:
            import httpx
            from sqlalchemy.exc import IntegrityError

            try:
                await self.store.insert(
                    "product_records",
                    {
                        "id": self.identity(owner),
                        "profile_id": owner,
                        "kind": "ai_credentials",
                        "payload": payload,
                    },
                )
            except (IntegrityError, httpx.HTTPStatusError) as exc:
                if isinstance(exc, httpx.HTTPStatusError) and exc.response.status_code != 409:
                    raise
                raise HTTPException(
                    409, "Your AI settings changed. Reload before saving."
                ) from None
        return await self.status(owner)

    async def remove(self, owner: Any, revision: int) -> Any:
        row = await self.row(owner)
        if not row:
            return await self.status(owner)
        if revision != row["sync_version"] or not await self.store.update(
            "product_records",
            self.identity(owner),
            {"payload": {}},
            where={"profile_id": owner, "sync_version": revision},
        ):
            raise HTTPException(409, "Your AI settings changed. Reload before removing the key.")
        return await self.status(owner)

    def provider(self, row: dict[str, Any]) -> Any:
        if self.container.settings.ai_disabled:
            raise HTTPException(503, "AI is disabled on this server")
        payload = row["payload"]
        try:
            key = self.cipher().decrypt(payload["key"].encode()).decode()
        except (HTTPException, InvalidToken, KeyError, ValueError):
            raise HTTPException(503, "Your saved API key is unavailable. Save it again.") from None
        return OpenAICompatibleProvider(
            base_url=PROVIDERS[payload["provider"]],
            api_key=key,
            default_model=payload["model"],
            request_timeout=self.container.settings.ai_request_timeout_seconds,
            client=self.container.http_client,
            max_tokens_limit=payload["max_tokens"],
        )

    async def active(self, owner: Any) -> Any:
        row = await self.row(owner)
        return row if row and row["payload"].get("key") and row["payload"].get("enabled") else None

    async def test(self, owner: Any) -> Any:
        row = await self.row(owner)
        if not row or not row["payload"].get("key"):
            raise HTTPException(422, "Save a key before testing the connection.")
        provider = self.provider(row)
        await provider.chat(
            ChatRequest(
                model=row["payload"]["model"],
                messages=[ChatMessage(role="user", content="Reply with OK.")],
                max_tokens=16,
                temperature=0,
            )
        )
        saved = await self.store.update(
            "product_records",
            self.identity(owner),
            {"payload": {**row["payload"], "verified_at": datetime.now(UTC).isoformat()}},
            where={"profile_id": owner, "sync_version": row["sync_version"]},
        )
        if not saved:
            raise HTTPException(409, "Your key changed during the test. Test the saved key again.")
        return await self.status(owner)


class PersonalSettings:
    def __init__(self, delegate: Any, row: dict[str, Any]) -> None:
        self.delegate, self.row = delegate, row

    async def get_or_default(self, owner: Any) -> Any:
        settings = dict(await self.delegate.get_or_default(owner))
        settings.update(
            active_model=f"cloud:{self.row['payload']['model']}",
            fallback_models=[],
            max_tokens=min(settings["max_tokens"], self.row["payload"]["max_tokens"]),
        )
        return settings


async def personal_ai_service(container: Any, owner: Any) -> Any:
    credentials = PersonalAI(container)
    row = await credentials.active(owner)
    if row is None:
        return container.ai_service
    from orovi.application.ai.ai_service import AIService
    from orovi.application.ai.summary_service import SummaryService
    from orovi.application.ai.workspace_context import WorkspaceContext
    from orovi.application.services.growth_service import GrowthService

    provider = credentials.provider(row)
    return AIService(
        ai_provider=provider,
        provider_for_model=lambda _: provider,
        conversation_service=container.conversation_service,
        memory_service=container.memory_service,
        summary_service=SummaryService(
            primary_store=container.primary_store,
            conversation_service=container.conversation_service,
            ai_provider=provider,
            max_tokens=row["payload"]["max_tokens"],
        ),
        settings_service=PersonalSettings(container.ai_settings_service, row),
        journal_service=container.journal_service,
        context_builder=container.context_builder,
        growth_service=GrowthService(container.primary_store),
        workspace_context=WorkspaceContext(container.primary_store),
    )


async def personal_agent_service(container: Any, owner: Any) -> Any:
    credentials = PersonalAI(container)
    row = await credentials.active(owner)
    if row is None:
        return container.agent_service
    from orovi.application.agent.agent_service import AgentService

    provider = credentials.provider(row)
    return AgentService(
        store=container.primary_store,
        ai_provider=provider,
        provider_for_model=lambda _: provider,
        settings_service=PersonalSettings(container.ai_settings_service, row),
        default_model=f"cloud:{row['payload']['model']}",
        services={
            "store": container.primary_store,
            "task_service": container.task_service,
            "journal_service": container.journal_service,
            "memory_service": container.memory_service,
            "coach_service": container.coach_service,
        },
    )
