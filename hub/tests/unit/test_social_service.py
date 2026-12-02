"""Unit tests for the social publishing service (calendar + dry-run/live)."""

from __future__ import annotations

from datetime import date, timedelta

import pytest

from orovi.application.dto.social_dto import SocialPublishIn
from orovi.application.social.launch_calendar import CALENDAR
from orovi.application.social.social_service import (
    SocialNotConfiguredError,
    SocialService,
    render_content,
    scheduled_at,
)
from orovi.config import Settings
from orovi.infrastructure.social.social_provider import (
    ProviderResult,
    SocialPostPayload,
    SocialProviderError,
)

LAUNCH = date(2026, 8, 24)


class FakeProvider:
    """Records calls; can be told to fail specific post ids."""

    name = "fake"

    def __init__(self, fail_ids: set[str] | None = None) -> None:
        self.calls: list[tuple[SocialPostPayload, str | None]] = []
        self._fail_ids = fail_ids or set()

    async def publish(
        self,
        payload: SocialPostPayload,
        *,
        previous_external_id: str | None = None,
    ) -> ProviderResult:
        self.calls.append((payload, previous_external_id))
        if payload.id in self._fail_ids:
            raise SocialProviderError(f"boom {payload.id}")
        return ProviderResult(external_id=f"tweet-{payload.id}")


def build_service(
    settings: Settings,
    provider: object | None = None,
) -> SocialService:
    return SocialService(provider=provider, settings=settings)


def test_calendar_renders_all_launch_posts(settings: Settings) -> None:
    service = build_service(settings)
    calendar = service.calendar(LAUNCH)

    assert calendar.provider == "unconfigured"
    assert calendar.configured is False
    assert calendar.launch_date == "2026-08-24"
    assert len(calendar.posts) == len(CALENDAR) == 8

    # The founder thread is Day 0 at 09:00, positions 1..5.
    thread = calendar.posts[:5]
    assert [p.id for p in thread] == [f"x-thread-day0-{i}" for i in range(1, 6)]
    assert all(p.thread for p in thread)
    assert all(p.scheduled_for == scheduled_at(CALENDAR[i], LAUNCH) for i, p in enumerate(thread))
    assert [p.position for p in thread] == [1, 2, 3, 4, 5]

    # Day 1: privacy post + the manual Reddit entry.
    privacy, reddit, product_hunt = calendar.posts[5:]
    assert privacy.id == "x-privacy-day1"
    assert privacy.scheduled_for.date() == LAUNCH + timedelta(days=1)
    assert reddit.id == "reddit-productivity-day1"
    assert reddit.auto_publish is False
    assert product_hunt.auto_publish is False

    # The [url] token is preserved when SOCIAL_LAUNCH_URL is unset.
    assert "[url]" in thread[-1].content


def test_calendar_substitutes_launch_url(settings: Settings) -> None:
    configured = Settings(
        DATABASE_URL=settings.database_url,
        SUPABASE_JWT_SECRET=settings.supabase_jwt_secret,
        HUB_JWT_SECRET=settings.hub_jwt_secret,
        PRIMARY_STORAGE=settings.primary_storage,
        OROVI_ENV=settings.orovi_env,
        SOCIAL_LAUNCH_URL="https://orovi.app",
    )
    calendar = build_service(configured).calendar(LAUNCH)
    last_thread = calendar.posts[4]
    assert "https://orovi.app" in last_thread.content
    assert "[url]" not in last_thread.content


def test_render_content_leaves_token_when_no_url() -> None:
    assert render_content("go → [url]", None) == "go → [url]"


def _sync_publish(service: SocialService, payload: SocialPublishIn):
    """Run the async publish in a sync test context."""
    import asyncio

    return asyncio.run(service.publish(payload))


def test_dry_run_returns_every_post_without_provider(settings: Settings) -> None:
    service = build_service(settings)
    result = _sync_publish(service, SocialPublishIn(dry_run=True, launch_date=LAUNCH))

    assert result.dry_run is True
    assert result.provider is None
    statuses = [r.status for r in result.results]
    assert statuses.count("dry_run") == 6
    assert statuses.count("skipped") == 2
    assert all(r.external_id is None for r in result.results)


def test_dry_run_respects_post_ids(settings: Settings) -> None:
    service = build_service(settings)
    result = _sync_publish(
        service,
        SocialPublishIn(
            dry_run=True,
            launch_date=LAUNCH,
            post_ids=["x-thread-day0-2", "reddit-productivity-day1"],
        ),
    )
    assert {r.post_id for r in result.results} == {
        "x-thread-day0-2",
        "reddit-productivity-day1",
    }
    assert [r.status for r in result.results] == ["dry_run", "skipped"]


def test_real_publish_without_provider_fails_closed(settings: Settings) -> None:
    service = build_service(settings)
    with pytest.raises(SocialNotConfiguredError):
        _sync_publish(service, SocialPublishIn(dry_run=False, launch_date=LAUNCH))


def test_live_publish_chains_thread_and_skips_manual(settings: Settings) -> None:
    provider = FakeProvider()
    service = build_service(settings, provider)
    result = _sync_publish(service, SocialPublishIn(dry_run=False, launch_date=LAUNCH))

    published = [r for r in result.results if r.status == "published"]
    skipped = [r for r in result.results if r.status == "skipped"]
    assert len(published) == 6
    assert [r.post_id for r in published] == [
        "x-thread-day0-1",
        "x-thread-day0-2",
        "x-thread-day0-3",
        "x-thread-day0-4",
        "x-thread-day0-5",
        "x-privacy-day1",
    ]
    assert {r.post_id for r in skipped} == {"reddit-productivity-day1", "product-hunt-day0"}

    # Thread chaining: each thread post is handed the previous tweet id;
    # the standalone privacy post resets the chain.
    chain_ids = [chain for _, chain in provider.calls]
    assert chain_ids[0] is None
    assert chain_ids[1] == "tweet-x-thread-day0-1"
    assert chain_ids[2] == "tweet-x-thread-day0-2"
    assert chain_ids[3] == "tweet-x-thread-day0-3"
    assert chain_ids[4] == "tweet-x-thread-day0-4"
    assert chain_ids[5] is None  # privacy post is standalone

    # External ids surface on results.
    assert published[1].external_id == "tweet-x-thread-day0-2"


def test_live_publish_stops_thread_on_failure(settings: Settings) -> None:
    provider = FakeProvider(fail_ids={"x-thread-day0-3"})
    service = build_service(settings, provider)
    result = _sync_publish(service, SocialPublishIn(dry_run=False, launch_date=LAUNCH))

    statuses = {r.post_id: r.status for r in result.results}
    assert statuses["x-thread-day0-1"] == "published"
    assert statuses["x-thread-day0-2"] == "published"
    assert statuses["x-thread-day0-3"] == "failed"
    # The rest of the thread is dropped, never orphaned.
    assert "x-thread-day0-4" not in statuses
    assert "x-thread-day0-5" not in statuses
    assert len(provider.calls) == 3


def test_due_only_filters_future_posts(settings: Settings) -> None:
    service = build_service(settings)
    # Launch three days out → nothing is due yet.
    future = date.today() + timedelta(days=3)
    result = _sync_publish(
        service,
        SocialPublishIn(dry_run=True, launch_date=future, due_only=True),
    )
    assert result.results == []

    # Launch three days ago → every post is due.
    past = date.today() - timedelta(days=3)
    result = _sync_publish(
        service,
        SocialPublishIn(dry_run=True, launch_date=past, due_only=True),
    )
    assert len(result.results) == 8
