"""One-shot backfill: recompute ``goals.progress_percent`` from milestones.

Deploy-time repair for rows created before the milestone rollup existed.
Goals without milestones are left untouched (they keep a manual
percentage). Idempotent — safe to re-run.

Usage:

    .venv/bin/python -m scripts.backfill_goal_progress
"""

from __future__ import annotations

import asyncio

from orovi.config import get_settings
from orovi.di.container import Container
from orovi.application.services.goal_service import GoalService


async def main() -> None:
    settings = get_settings()
    container = Container(settings)
    service = GoalService(container.primary_store)
    updated = await service.backfill_progress()
    print(f"backfill_goal_progress: updated {updated} goal(s)")


if __name__ == "__main__":
    asyncio.run(main())
