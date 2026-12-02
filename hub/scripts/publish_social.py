"""Launch-week social publishing CLI (dry-run by default).

Renders the calendar from ``docs/Marketing.md`` §6 as schedule-ready
payloads and — only when the provider is configured and you explicitly
pass ``--live`` — posts them through X API v2 or a webhook.

Usage:

    # Preview the whole calendar (no network, no keys needed)
    .venv/bin/python -m scripts.publish_social

    # Preview one post, rendered for a specific launch date
    .venv/bin/python -m scripts.publish_social --post-id x-thread-day0-1 \\
        --launch-date 2026-08-24

    # Publish only posts due today or earlier (cron-friendly)
    .venv/bin/python -m scripts.publish_social --due-only

    # Actually post (requires SOCIAL_ENABLED=true + provider keys in hub/.env)
    .venv/bin/python -m scripts.publish_social --live --due-only

Exit code is 1 if any selected post fails to publish.
"""

from __future__ import annotations

import argparse
import asyncio
import sys
from datetime import date
from typing import NoReturn

from orovi.application.dto.social_dto import SocialPublishIn
from orovi.application.social.social_service import SocialNotConfiguredError
from orovi.config import get_settings
from orovi.di.container import Container


def _fail(message: str) -> NoReturn:
    print(f"publish_social: error: {message}", file=sys.stderr)
    raise SystemExit(1)


def _print_calendar(container: Container, launch_date: date | None) -> None:
    service = container.social_service
    calendar = service.calendar(launch_date)
    print(
        f"provider: {calendar.provider} "
        f"({'configured' if calendar.configured else 'NOT configured — dry-run only'})"
    )
    print(f"launch_date: {calendar.launch_date}")
    print("-" * 72)
    for post in calendar.posts:
        tag = "  " if post.auto_publish else "(manual)"
        print(
            f"{post.scheduled_for:%Y-%m-%d %H:%M}  {post.id:<24} {tag} "
            f"{post.channel}{'#' + str(post.position) if post.position else ''}"
        )
    print("-" * 72)


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Publish the launch-week social calendar (dry-run by default)."
    )
    parser.add_argument(
        "--live",
        action="store_true",
        help="Actually post (requires SOCIAL_ENABLED=true + provider keys in hub/.env).",
    )
    parser.add_argument(
        "--post-id",
        action="append",
        default=[],
        help="Publish only this post id (repeatable). Default: the whole calendar.",
    )
    parser.add_argument(
        "--due-only",
        action="store_true",
        help="Only posts scheduled for today or earlier.",
    )
    parser.add_argument(
        "--launch-date",
        type=date.fromisoformat,
        default=None,
        help="Launch date YYYY-MM-DD (default: today).",
    )
    args = parser.parse_args()

    container = Container(get_settings())
    _print_calendar(container, args.launch_date)

    payload = SocialPublishIn(
        post_ids=args.post_id or None,
        dry_run=not args.live,
        due_only=args.due_only,
        launch_date=args.launch_date,
    )

    try:
        result = asyncio.run(container.social_service.publish(payload))
    except SocialNotConfiguredError as exc:
        _fail(str(exc))

    for item in result.results:
        suffix = (
            f" -> {item.external_id}"
            if item.status == "published" and item.external_id
            else f" ({item.error})" if item.error else ""
        )
        print(f"{item.status:<10} {item.post_id:<24} {item.scheduled_for:%Y-%m-%d %H:%M}{suffix}")

    failed = [r for r in result.results if r.status == "failed"]
    print(f"\n{len(result.results)} post(s), {len(failed)} failed")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
