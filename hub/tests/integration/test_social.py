"""Integration tests for /api/v1/social (calendar + publish)."""

from __future__ import annotations

from orovi.application.social.social_service import SocialService
from orovi.infrastructure.social.social_provider import (
    ProviderResult,
    SocialPostPayload,
)


class FakeProvider:
    name = "fake"

    def __init__(self) -> None:
        self.calls: list[SocialPostPayload] = []

    async def publish(
        self,
        payload: SocialPostPayload,
        *,
        previous_external_id: str | None = None,
    ) -> ProviderResult:
        self.calls.append(payload)
        return ProviderResult(external_id=f"tweet-{payload.id}")


def test_calendar_requires_auth(client) -> None:
    response = client.get("/api/v1/social/calendar")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "missing_token"


def test_calendar_returns_launch_posts(client, auth_headers) -> None:
    response = client.get("/api/v1/social/calendar", headers=auth_headers)
    assert response.status_code == 200

    data = response.json()["data"]
    assert data["provider"] == "unconfigured"
    assert data["configured"] is False

    posts = data["posts"]
    assert len(posts) == 8
    assert [p["id"] for p in posts[:5]] == [
        "x-thread-day0-1",
        "x-thread-day0-2",
        "x-thread-day0-3",
        "x-thread-day0-4",
        "x-thread-day0-5",
    ]
    assert posts[4]["content"].endswith("→ [url]")


def test_calendar_accepts_launch_date_override(client, auth_headers) -> None:
    response = client.get("/api/v1/social/calendar?launch_date=2026-08-24", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["launch_date"] == "2026-08-24"
    assert data["posts"][0]["scheduled_for"].startswith("2026-08-24T09:00")


def test_dry_run_publish_previews_every_post(client, auth_headers) -> None:
    response = client.post("/api/v1/social/publish", json={"dry_run": True}, headers=auth_headers)
    assert response.status_code == 200

    data = response.json()["data"]
    assert data["dry_run"] is True
    statuses = [r["status"] for r in data["results"]]
    assert statuses.count("dry_run") == 6
    assert statuses.count("skipped") == 2


def test_real_publish_without_config_fails_closed(client, auth_headers) -> None:
    response = client.post("/api/v1/social/publish", json={"dry_run": False}, headers=auth_headers)
    assert response.status_code == 503
    error = response.json()["error"]
    assert error["code"] == "social_not_configured"
    assert "SOCIAL_ENABLED" in error["message"]


def test_publish_respects_post_ids(client, auth_headers) -> None:
    response = client.post(
        "/api/v1/social/publish",
        json={
            "dry_run": True,
            "launch_date": "2026-08-24",
            "post_ids": ["x-thread-day0-2"],
        },
        headers=auth_headers,
    )
    assert response.status_code == 200
    results = response.json()["data"]["results"]
    assert [r["post_id"] for r in results] == ["x-thread-day0-2"]
    assert results[0]["status"] == "dry_run"


def test_publish_live_with_configured_provider(client, auth_headers, monkeypatch) -> None:
    fake = FakeProvider()
    container = client.app.state.container
    monkeypatch.setattr(
        container,
        "_social_service",
        SocialService(provider=fake, settings=container.settings),
    )

    response = client.post(
        "/api/v1/social/publish",
        json={"dry_run": False, "launch_date": "2026-08-24"},
        headers=auth_headers,
    )
    assert response.status_code == 200

    data = response.json()["data"]
    assert data["provider"] == "fake"
    published = [r for r in data["results"] if r["status"] == "published"]
    assert len(published) == 6
    assert published[4]["external_id"] == "tweet-x-thread-day0-5"
    # Manual posts never reach a provider.
    assert len(fake.calls) == 6
