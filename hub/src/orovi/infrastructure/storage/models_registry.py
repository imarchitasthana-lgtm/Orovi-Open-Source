"""SQLAlchemy ORM model registry, shared by primary and cache adapters.

Single source of truth for which Python ORM class backs each Orovi
table name, plus the column-projection helpers (uuid coercion, ORM
instance → plain dict) used uniformly by both adapters. Imported
by ``local_table_store.py`` (single-row primary writes),
``local_cache_store.py`` (cache bulk writes), and
``local_cache_admin.py`` (cache rebuild / truncate) so the schema
evolves in exactly one place.

ADR-009 keeps the public surface split between ``TableStore`` and
``CacheStore``; the registry sits below both adapters, in the
infrastructure layer, and is shared by name only.
"""

import uuid
from datetime import UTC, date, datetime
from typing import Any, cast

import sqlalchemy
from sqlalchemy.types import Uuid

from orovi.infrastructure.database.models import (
    ActivitySnapshot,
    AgentStep,
    AgentTask,
    AIConversation,
    AIMemory,
    AIMessage,
    AISettings,
    AISummary,
    BetaWaitlistEntry,
    Book,
    BookNote,
    CalendarConnection,
    CalendarEvent,
    DailyPlan,
    Device,
    FocusBlocklist,
    FocusInterruption,
    FocusSession,
    Goal,
    Habit,
    HabitCompletion,
    HealthEntry,
    Household,
    HouseholdMember,
    JournalEntry,
    Milestone,
    Notification,
    NotificationBatch,
    NotificationPreference,
    ProductivityReport,
    ProductRecord,
    Profile,
    ReadingSession,
    ReadingStreak,
    ReferralCode,
    Routine,
    RoutineCompletion,
    ScheduleBlock,
    Subtask,
    SupportTicket,
    SyncCursor,
    SyncOutbox,
    Task,
    TaskAttachment,
    TaskDependency,
    UserSetting,
)
from orovi.infrastructure.database.models.base import Base

TABLE_MODELS: dict[str, type[Base]] = {
    "product_records": ProductRecord,
    "routines": Routine,
    "routine_completions": RoutineCompletion,
    "habits": Habit,
    "habit_completions": HabitCompletion,
    "households": Household,
    "profiles": Profile,
    "household_members": HouseholdMember,
    "devices": Device,
    "tasks": Task,
    "subtasks": Subtask,
    "task_dependencies": TaskDependency,
    "task_attachments": TaskAttachment,
    "calendar_events": CalendarEvent,
    "calendar_connections": CalendarConnection,
    "daily_plans": DailyPlan,
    "schedule_blocks": ScheduleBlock,
    "books": Book,
    "reading_sessions": ReadingSession,
    "book_notes": BookNote,
    "reading_streaks": ReadingStreak,
    "focus_sessions": FocusSession,
    "focus_interruptions": FocusInterruption,
    "journal_entries": JournalEntry,
    "activity_snapshots": ActivitySnapshot,
    "productivity_reports": ProductivityReport,
    "ai_conversations": AIConversation,
    "ai_messages": AIMessage,
    "ai_memory": AIMemory,
    "ai_settings": AISettings,
    "aisummary": AISummary,
    "goals": Goal,
    "goal_milestones": Milestone,
    "notifications": Notification,
    "notification_batches": NotificationBatch,
    "notification_preferences": NotificationPreference,
    "user_settings": UserSetting,
    "sync_outbox": SyncOutbox,
    "sync_cursors": SyncCursor,
    "focus_blocklists": FocusBlocklist,
    "support_tickets": SupportTicket,
    "beta_waitlist": BetaWaitlistEntry,
    "referral_codes": ReferralCode,
    "health_entries": HealthEntry,
    "agent_tasks": AgentTask,
    "agent_steps": AgentStep,
}


def resolve_model(table: str) -> type[Base]:
    """Look up the ORM class for a Orovi table name."""
    try:
        return TABLE_MODELS[table]
    except KeyError as exc:
        raise ValueError(f"Unknown table: {table}") from exc


def column_to_dict(obj: Any) -> dict[str, Any]:
    """Project an ORM instance into a plain ``{column_name: value}`` dict.

    Single source of truth for the storage wire format — both
    ``local_table_store.py`` and ``local_cache_store.py`` consume
    this helper so a future schema column addition only touches one
    location.
    """

    table = cast(Any, obj).__table__
    values = {c.name: getattr(obj, c.name) for c in table.columns}
    for column in table.columns:
        value = values[column.name]
        if (
            isinstance(column.type, sqlalchemy.DateTime)
            and column.type.timezone
            and isinstance(value, datetime)
            and value.tzinfo is None
        ):
            values[column.name] = value.replace(tzinfo=UTC)
    return values


def coerce_record(model: type, record: dict[str, Any]) -> dict[str, Any]:
    """Coerce wire-shaped values into ORM-native Python values.

    Orovi's primary and cache adapters both call ``insert`` /
    ``update`` / ``bulk_upsert`` with dict-shaped records whose UUID
    values may arrive as strings (PostgREST JSON shape) or
    ``uuid.UUID`` (in-process), and whose timestamps may arrive as
    ISO-8601 strings (JSON) or ``datetime`` (in-process). The
    Supabase adapter posts the dict as JSON verbatim (strings are
    correct there); the SQLite adapter needs native objects.
    Centralising the coercion keeps the wire schema identical across
    both adapters so a future HTTP boundary change is one diff
    instead of two.
    """

    coerced: dict[str, Any] = {}
    for column in cast(Any, model).__table__.columns:
        if column.name not in record:
            continue
        value = record[column.name]
        if value is not None and isinstance(column.type, Uuid) and not isinstance(value, uuid.UUID):
            value = uuid.UUID(str(value))
        if (
            value is not None
            and isinstance(value, str)
            and isinstance(column.type, sqlalchemy.DateTime)
        ):
            value = datetime.fromisoformat(value)
        if (
            value is not None
            and isinstance(value, str)
            and isinstance(column.type, sqlalchemy.Date)
        ):
            value = date.fromisoformat(value)
        if (
            isinstance(column.type, sqlalchemy.DateTime)
            and column.type.timezone
            and isinstance(value, datetime)
        ):
            value = value.astimezone(UTC) if value.tzinfo else value.replace(tzinfo=UTC)
        coerced[column.name] = value
    return coerced


def stamp_sync_metadata(
    obj: Any,
    *,
    status: str,
    bump_version: bool = False,
    touch_updated_at: bool = True,
) -> None:
    """Stamp the three sync-tracking columns after a write.

    Centralised here so ``local_table_store._update_sync`` /
    ``_delete_sync`` and ``local_cache_store._bulk_upsert_sync`` /
    ``_bulk_delete_sync`` agree on the contract. ``sync_status`` is
    always set; ``sync_version`` / ``updated_at`` are conditional
    per the operation:

    - ``update`` / ``delete`` (primary): ``bump_version=True``,
      ``touch_updated_at=True`` — every change moves the row
      forward by one version and refreshes ``updated_at``.
    - ``bulk_upsert`` on an EXISTING cache row: same as above
      because the row's delta is real.
    - ``bulk_upsert`` on a NEW cache row: ``bump_version=False``
      because ``sync_version`` already starts at ``1`` via the
      ``SyncMixin`` default. ``touch_updated_at=False`` would also
      apply if we wanted; the ORM column default already stamps
      ``func.now()`` so we leave it.
    - ``bulk_delete`` (cache): ``bump_version=True``
      (``deleted_at`` is stamped inline by the caller itself),
      ``touch_updated_at=False`` because soft-deletes do not need
      to pretend the row is freshly updated.

    All three column writes use ``hasattr`` so the helper is safe
    to call against any ORM class, even one that does not mix in
    :class:`SyncMixin`.
    """
    now = datetime.now(UTC)
    if touch_updated_at and hasattr(obj, "updated_at"):
        obj.updated_at = now
    if bump_version and hasattr(obj, "sync_version"):
        obj.sync_version = (obj.sync_version or 1) + 1
    if hasattr(obj, "sync_status"):
        obj.sync_status = status
