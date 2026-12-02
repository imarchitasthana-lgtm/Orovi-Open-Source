"""ConversationService — AIConversation + AIMessage CRUD.

Backed by the existing ``TableStore``; follows ADR-009's write
boundary (single-row primary writes only).
"""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Any

from orovi.infrastructure.storage.table_store import TableStore


class ConversationService:
    """Manage chat conversations and their message rows."""

    CONVERSATION_TABLE = "ai_conversations"
    MESSAGE_TABLE = "ai_messages"

    def __init__(self, primary_store: TableStore) -> None:
        self._primary = primary_store

    async def list_conversations(
        self,
        profile_id: uuid.UUID,
        *,
        limit: int = 20,
    ) -> list[dict[str, Any]]:
        rows = list(
            await self._primary.list(self.CONVERSATION_TABLE, filters={"profile_id": profile_id})
        )
        rows.sort(
            key=lambda r: r.get("updated_at") or r.get("created_at") or "",
            reverse=True,
        )
        return rows[:limit]

    async def get_conversation(self, conversation_id: uuid.UUID) -> dict[str, Any] | None:
        return await self._primary.get(self.CONVERSATION_TABLE, conversation_id)

    async def list_messages(
        self,
        conversation_id: uuid.UUID,
        *,
        limit: int = 20,
    ) -> list[dict[str, Any]]:
        rows = list(
            await self._primary.list(
                self.MESSAGE_TABLE, filters={"conversation_id": conversation_id}
            )
        )
        rows.sort(key=lambda r: r.get("created_at") or "")
        return rows[-limit:]

    async def rename(
        self, profile_id: uuid.UUID, conversation_id: uuid.UUID, title: str
    ) -> dict[str, Any] | None:
        row = await self.get_conversation(conversation_id)
        if row is None or str(row["profile_id"]) != str(profile_id):
            raise KeyError("Conversation not found")
        return await self._primary.update(
            self.CONVERSATION_TABLE,
            conversation_id,
            {"title": title},
            where={"profile_id": profile_id, "sync_version": row["sync_version"]},
        )

    async def delete(self, profile_id: uuid.UUID, conversation_id: uuid.UUID) -> bool:
        """Remove an owned conversation from active history and recall."""
        row = await self.get_conversation(conversation_id)
        if row is None or str(row["profile_id"]) != str(profile_id):
            raise KeyError("Conversation not found")
        return await self._primary.delete(self.CONVERSATION_TABLE, conversation_id)

    async def create_conversation(
        self,
        profile_id: uuid.UUID,
        *,
        title: str | None = None,
    ) -> dict[str, Any]:
        today = datetime.now(UTC).date().isoformat()
        record = {
            "profile_id": profile_id,
            "title": title or f"Conversation {today}",
        }
        return await self._primary.insert(self.CONVERSATION_TABLE, record)

    async def append_message(
        self,
        conversation_id: uuid.UUID,
        *,
        role: str,
        content: str,
        model: str | None = None,
        prompt_tokens: int | None = None,
        completion_tokens: int | None = None,
    ) -> dict[str, Any]:
        if role not in {"user", "assistant", "system"}:
            raise ValueError(f"invalid role {role!r}")
        record: dict[str, Any] = {
            "conversation_id": conversation_id,
            "role": role,
            "content": content,
            "model": model,
            "prompt_tokens": prompt_tokens,
            "completion_tokens": completion_tokens,
            "token_count": (
                (prompt_tokens or 0) + (completion_tokens or 0)
                if prompt_tokens is not None or completion_tokens is not None
                else None
            ),
        }
        return await self._primary.insert(self.MESSAGE_TABLE, record)

    async def delete_message(self, conversation_id: uuid.UUID, message_id: uuid.UUID) -> bool:
        """Delete a specific message from a conversation."""
        return await self._primary.delete(self.MESSAGE_TABLE, message_id)

    async def create_with_user_message(
        self,
        profile_id: uuid.UUID,
        user_message: str,
        *,
        title: str | None = None,
    ) -> tuple[dict[str, Any], dict[str, Any]]:
        """Create a conversation and append the first user message in
        a single transaction-free pair of writes. Returns the
        conversation row and the appended user message row.
        """

        conversation = await self.create_conversation(profile_id, title=title)
        conversation_id = uuid.UUID(str(conversation["id"]))
        message = await self.append_message(conversation_id, role="user", content=user_message)
        return conversation, message

    async def append_assistant_message(
        self,
        conversation_id: uuid.UUID,
        *,
        content: str,
        model: str | None,
        prompt_tokens: int | None,
        completion_tokens: int | None,
    ) -> dict[str, Any]:
        return await self.append_message(
            conversation_id,
            role="assistant",
            content=content,
            model=model,
            prompt_tokens=prompt_tokens,
            completion_tokens=completion_tokens,
        )
