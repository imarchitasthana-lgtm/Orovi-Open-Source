"""Pydantic DTOs for the customer support surface.

* ``SupportTicketIn`` — what a user submits from the support form.
* ``SupportTicketOut`` — one stored ticket (wire shape).
* ``SupportDiagnosticsOut`` — the privacy-safe system facts a support
  reply can ask for. Deliberately contains **no user content**: no
  journal text, no task titles, no notes — only environment + subsystem
  health facts.
"""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator

SupportCategory = Literal["general", "bug", "privacy", "ai", "billing", "feature"]
SupportStatus = Literal["open", "closed"]

CATEGORY_VALUES: tuple[str, ...] = ("general", "bug", "privacy", "ai", "billing", "feature")


class SupportTicketIn(BaseModel):
    """A support ticket submission."""

    subject: str = Field(min_length=3, max_length=120)
    message: str = Field(min_length=10, max_length=5000)
    contact: str | None = Field(default=None, max_length=254)
    category: SupportCategory = "general"

    @field_validator("subject", "message")
    @classmethod
    def _strip_text(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("must not be blank")
        return stripped

    @field_validator("contact")
    @classmethod
    def _strip_contact(cls, value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None


class SupportTicketOut(BaseModel):
    """One stored ticket."""

    id: str
    created_at: datetime
    updated_at: datetime
    subject: str
    message: str
    contact: str | None = None
    category: str
    status: str
    resolved_at: datetime | None = None


class SupportDiagnosticsOut(BaseModel):
    """Non-personal system facts for triage.

    The privacy contract: this payload must never contain user content.
    If a fact would reveal something the user wrote, it does not belong
    here — the support reply asks for a screenshot instead.
    """

    orovi_env: str
    storage_backend: str
    database_driver: str
    ai_provider: str
    ai_configured: bool
    ai_default_model: str
    social_provider: str
    social_configured: bool
    server_time: str
