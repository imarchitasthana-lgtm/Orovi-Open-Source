"""Application-layer AI services.

Public surface:

* :class:`AIService` — the single orchestrator the route layer
  calls.
* :class:`ConversationService` — AIConversation + AIMessage CRUD.
* :class:`MemoryService` — long-term memory with deterministic
  importance×recency ranking and archive semantics.
* :class:`SummaryService` — daily / weekly / monthly rollups stored
  in AISummary.
* :class:`ContextBuilder` — proportional token budget enforcement.
* :class:`AISettingsService` — per-profile AI settings.
* :mod:`orovi.application.ai.prompts` — f-string templates.

ADR references: ADR-010 (AI Provider), ADR-011 (Memory Engine),
ADR-012 (Streaming Contract).
"""

from __future__ import annotations

from orovi.application.ai.ai_service import AIService
from orovi.application.ai.aisettings_service import AISettingsService
from orovi.application.ai.context_builder import (
    ContextBuilder,
    ContextBuildError,
    ContextBuildResult,
)
from orovi.application.ai.conversation_service import ConversationService
from orovi.application.ai.memory_service import MemoryService
from orovi.application.ai.summary_service import SummaryService

__all__ = [
    "AIService",
    "AISettingsService",
    "ContextBuildError",
    "ContextBuilder",
    "ContextBuildResult",
    "ConversationService",
    "MemoryService",
    "SummaryService",
]
