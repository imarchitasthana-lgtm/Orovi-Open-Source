"""Social publishing service — launch-week calendar + dry-run / live posting.

Responsibilities:

* Render the launch calendar (:mod:`launch_calendar`) into wire-ready
  payloads with computed ``scheduled_for`` datetimes and the ``[url]``
  token substituted from ``SOCIAL_LAUNCH_URL``.
* Publish selected posts through the configured
  :class:`~orovi.infrastructure.social.social_provider.SocialProvider`
  with X-thread chaining (each thread post replies to the previous).
* Fail closed: a real publish without a configured provider raises
  :class:`SocialNotConfiguredError` (mapped to 503 by the router).
  Dry-run never touches the network.
"""

from __future__ import annotations

from datetime import date, datetime, time, timedelta

from orovi.application.dto.social_dto import (
    SocialCalendarOut,
    SocialPostOut,
    SocialPublishIn,
    SocialPublishOut,
    SocialPublishResult,
)
from orovi.application.social.launch_calendar import CALENDAR, CalendarPost
from orovi.config import Settings
from orovi.infrastructure.social.social_provider import (
    ProviderResult,
    SocialPostPayload,
    SocialProvider,
    SocialProviderError,
)

# Tokens in the drafts that get replaced by SOCIAL_LAUNCH_URL when set.
_URL_TOKENS = ("[url]", "{url}")


class SocialNotConfiguredError(RuntimeError):
    """Raised when a real publish is attempted without a provider."""


def render_content(content: str, launch_url: str | None) -> str:
    """Substitute the landing URL for ``[url]``/``{url}`` tokens.

    When ``launch_url`` is unset the token is preserved verbatim so a
    dry-run preview shows exactly what a human would need to paste.
    """
    if not launch_url:
        return content
    for token in _URL_TOKENS:
        content = content.replace(token, launch_url)
    return content


def scheduled_at(post: CalendarPost, launch_date: date) -> datetime:
    """Compute the post's scheduled datetime from its day offset + time."""
    hour_text, _, minute_text = post.time.partition(":")
    hour = int(hour_text) if hour_text else 9
    minute = int(minute_text) if minute_text else 0
    return datetime.combine(launch_date + timedelta(days=post.day_offset), time(hour, minute))


def _render_out(post: CalendarPost, launch_date: date, launch_url: str | None) -> SocialPostOut:
    return SocialPostOut(
        id=post.id,
        channel=post.channel,
        day_offset=post.day_offset,
        scheduled_for=scheduled_at(post, launch_date),
        thread=post.thread,
        position=post.position,
        auto_publish=post.auto_publish,
        content=render_content(post.content, launch_url),
    )


class SocialService:
    """Publishes the launch-week calendar through a configured provider."""

    def __init__(
        self,
        *,
        provider: SocialProvider | None,
        settings: Settings,
    ) -> None:
        self._provider = provider
        self._settings = settings

    @property
    def provider_name(self) -> str:
        return self._provider.name if self._provider is not None else "unconfigured"

    @property
    def configured(self) -> bool:
        return self._provider is not None

    def calendar(self, launch_date: date | None = None) -> SocialCalendarOut:
        """Render the full launch calendar (never touches the network)."""
        launch = launch_date or date.today()
        return SocialCalendarOut(
            provider=self.provider_name,
            configured=self.configured,
            launch_date=launch.isoformat(),
            posts=[
                _render_out(post, launch, self._settings.social_launch_url) for post in CALENDAR
            ],
        )

    async def publish(self, payload: SocialPublishIn) -> SocialPublishOut:
        """Publish selected calendar posts (dry-run or live).

        ``payload.post_ids`` of ``None`` selects the whole calendar.
        Manual posts (``auto_publish=False``) are always skipped, never
        posted.
        """
        launch = payload.launch_date or date.today()

        selected: list[CalendarPost] = list(CALENDAR)
        if payload.post_ids is not None:
            requested = set(payload.post_ids)
            selected = [post for post in CALENDAR if post.id in requested]

        if payload.due_only:
            now = datetime.now()
            selected = [post for post in selected if scheduled_at(post, launch) <= now]

        if payload.dry_run or self._provider is None:
            if not payload.dry_run:
                raise SocialNotConfiguredError(
                    "Social publishing is not configured: set SOCIAL_ENABLED=true and "
                    f"the provider keys for SOCIAL_PROVIDER={self._settings.social_provider!r} "
                    "in hub/.env, or call with dry_run=true to preview."
                )
            results = [
                SocialPublishResult(
                    post_id=post.id,
                    scheduled_for=scheduled_at(post, launch),
                    status="skipped" if not post.auto_publish else "dry_run",
                )
                for post in selected
            ]
            return SocialPublishOut(
                dry_run=True,
                provider=None,
                results=results,
            )

        results = await self._publish_live(selected, launch)
        return SocialPublishOut(
            dry_run=False,
            provider=self.provider_name,
            results=results,
        )

    async def _publish_live(
        self, selected: list[CalendarPost], launch: date
    ) -> list[SocialPublishResult]:
        assert self._provider is not None  # guarded by ``publish``
        results: list[SocialPublishResult] = []
        previous_external_id: str | None = None

        for post in selected:
            scheduled = scheduled_at(post, launch)
            if not post.auto_publish:
                results.append(
                    SocialPublishResult(
                        post_id=post.id,
                        scheduled_for=scheduled,
                        status="skipped",
                    )
                )
                continue

            # Thread chaining: only a thread post replies to its predecessor;
            # a standalone post resets the chain so it is never a reply.
            chain_id = previous_external_id if post.thread else None
            try:
                provider_result: ProviderResult = await self._provider.publish(
                    SocialPostPayload(
                        id=post.id,
                        channel=post.channel,
                        scheduled_for=scheduled,
                        thread_position=post.position,
                        text=render_content(post.content, self._settings.social_launch_url),
                    ),
                    previous_external_id=chain_id,
                )
            except SocialProviderError as exc:
                results.append(
                    SocialPublishResult(
                        post_id=post.id,
                        scheduled_for=scheduled,
                        status="failed",
                        error=str(exc),
                    )
                )
                # A failed thread post would orphan the rest of the chain —
                # stop rather than post dangling replies.
                if post.thread:
                    break
                continue

            if post.thread:
                previous_external_id = provider_result.external_id or previous_external_id
            else:
                previous_external_id = None

            results.append(
                SocialPublishResult(
                    post_id=post.id,
                    scheduled_for=scheduled,
                    status="published",
                    external_id=provider_result.external_id,
                )
            )

        return results
