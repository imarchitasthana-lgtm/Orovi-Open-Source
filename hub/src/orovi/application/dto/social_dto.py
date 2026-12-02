"""Pydantic DTOs for the social publishing pipeline."""

from __future__ import annotations

from datetime import date, datetime

from pydantic import BaseModel, Field


class SocialPostOut(BaseModel):
    """One calendar entry, rendered for the wire."""

    id: str
    channel: str
    day_offset: int
    scheduled_for: datetime
    thread: bool = False
    position: int | None = None
    auto_publish: bool = True
    content: str


class SocialCalendarOut(BaseModel):
    """The full launch-week calendar (GET /api/v1/social/calendar)."""

    provider: str
    configured: bool
    launch_date: str
    posts: list[SocialPostOut]


class SocialPublishIn(BaseModel):
    """Publish request (POST /api/v1/social/publish)."""

    # None = every calendar post (subject to ``due_only``).
    post_ids: list[str] | None = None
    # True = render payloads without contacting any provider.
    dry_run: bool = False
    # Only posts whose scheduled time is now or earlier.
    due_only: bool = False
    # Override the launch date (defaults to today).
    launch_date: date | None = None


class SocialPublishResult(BaseModel):
    """Outcome of one post in a publish run."""

    post_id: str
    scheduled_for: datetime
    # "dry_run" | "published" | "skipped" | "failed"
    status: str
    external_id: str | None = None
    error: str | None = Field(default=None, max_length=500)


class SocialPublishOut(BaseModel):
    """Result of a publish run (POST /api/v1/social/publish)."""

    dry_run: bool
    provider: str | None
    results: list[SocialPublishResult]
