"""Launch-week content calendar — machine-readable mirror of ``docs/Marketing.md`` §6.

The marketing kit holds the paste-ready drafts; this module is the
API-postable rendering of them. Adding an entry here makes it appear in
``GET /api/v1/social/calendar`` and become eligible for
``POST /api/v1/social/publish``.

``day_offset`` is days from the launch date (day 0 = launch). Posts with
``auto_publish=False`` (Reddit / Product Hunt) are shown in the calendar
so the whole plan is visible, but the publisher skips them — they are
manual-by-design per Marketing.md §4.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class CalendarPost:
    id: str
    channel: str
    day_offset: int
    content: str
    thread: bool = False
    position: int | None = None
    auto_publish: bool = True
    time: str = "09:00"


CALENDAR: tuple[CalendarPost, ...] = (
    # --- X thread — Day 0 (the founder story) -------------------------------
    CalendarPost(
        id="x-thread-day0-1",
        channel="x",
        day_offset=0,
        thread=True,
        position=1,
        content=(
            "I got tired of apps that mine my journal to sell me ads. So I built "
            "Orovi — a private life OS where the AI runs on my own hardware."
        ),
    ),
    CalendarPost(
        id="x-thread-day0-2",
        channel="x",
        day_offset=0,
        thread=True,
        position=2,
        content=(
            "Journaling, flexible routines, reading, tasks. One calm surface, not twelve "
            "notifications. The whole thing is designed around one idea: a small "
            "step beats a perfect plan."
        ),
    ),
    CalendarPost(
        id="x-thread-day0-3",
        channel="x",
        day_offset=0,
        thread=True,
        position=3,
        content=(
            "The AI reads your actual week — your journal, your tasks, your "
            "reading — so it suggests 'review Biology tomorrow' instead of "
            "'meditate more'."
        ),
    ),
    CalendarPost(
        id="x-thread-day0-4",
        channel="x",
        day_offset=0,
        thread=True,
        position=4,
        content=(
            "Privacy isn't a feature here, it's the architecture. Local model. "
            "Your data, your machine. No training on your thoughts, ever."
        ),
    ),
    CalendarPost(
        id="x-thread-day0-5",
        channel="x",
        day_offset=0,
        thread=True,
        position=5,
        content="Beta is live. One account, one device handshake, and it's yours. → [url]",
    ),
    # --- X post — privacy (Day 1) -------------------------------------------
    CalendarPost(
        id="x-privacy-day1",
        channel="x",
        day_offset=1,
        content=(
            "Your journal is the most personal file on your computer. Orovi keeps "
            "it that way: cloud AI with clear context controls. If you wouldn't put it "
            "in a SaaS, it doesn't belong there. → [url]"
        ),
    ),
    # --- Manual-by-design (shown in calendar, never auto-posted) ------------
    CalendarPost(
        id="reddit-productivity-day1",
        channel="reddit",
        day_offset=1,
        auto_publish=False,
        content=(
            "What got me was the AI grounding — it read my journal and told me my "
            "Tuesday was heavy before I did. Runs locally, so there's no 'your "
            "data trains our model' clause. I've been using it for a bit if "
            "anyone wants details. [url]"
        ),
    ),
    CalendarPost(
        id="product-hunt-day0",
        channel="product_hunt",
        day_offset=0,
        auto_publish=False,
        content=(
            "Tagline: A private life OS with an AI that uses cloud AI with context controls. "
            "First comment: the founder story (same 5 beats as the X thread), "
            "then a note that the device handshake + journal + AI chat are live "
            "and demoable."
        ),
    ),
)


def get_post(post_id: str) -> CalendarPost | None:
    """Look up a calendar entry by id."""
    for post in CALENDAR:
        if post.id == post_id:
            return post
    return None
