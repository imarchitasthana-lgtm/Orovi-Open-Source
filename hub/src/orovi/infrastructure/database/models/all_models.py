"""SQLAlchemy ORM models mirroring the Phase 0 database schema."""

import uuid
from datetime import date, datetime
from enum import StrEnum
from typing import Any

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    Time,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.types import JSON, Uuid

from orovi.infrastructure.database.models.base import Base, SyncMixin, sync_table_args


# ---------------------------------------------------------------------------
# Enumerations (stored as TEXT)
# ---------------------------------------------------------------------------
class UserRole(StrEnum):
    MEMBER = "member"
    ADMIN = "admin"


class TaskType(StrEnum):
    HOMEWORK = "homework"
    READING = "reading"
    BUSINESS = "business"
    PROJECT = "project"
    EXERCISE = "exercise"
    CHORE = "chore"
    APPOINTMENT = "appointment"
    PERSONAL = "personal"


class TaskPriority(StrEnum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    URGENT = "urgent"


class TaskStatus(StrEnum):
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class EventCategory(StrEnum):
    SCHOOL = "school"
    SPORTS = "sports"
    HOMEWORK = "homework"
    APPOINTMENT = "appointment"
    BIRTHDAY = "birthday"
    FAMILY = "family"
    BUSINESS = "business"
    PROJECT = "project"


class RecurrenceFreq(StrEnum):
    NONE = "none"
    DAILY = "daily"
    WEEKLY = "weekly"
    MONTHLY = "monthly"


class FocusSessionStatus(StrEnum):
    ACTIVE = "active"
    PAUSED = "paused"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class NotificationType(StrEnum):
    HOMEWORK = "homework"
    READING = "reading"
    SPORTS = "sports"
    APPOINTMENT = "appointment"
    DISTRACTION = "distraction"
    LONG_SESSION = "long_session"
    DEADLINE = "deadline"
    MILESTONE = "milestone"
    FOCUS = "focus"
    SYSTEM = "system"
    DAILY_PLAN_READY = "daily_plan_ready"
    FOCUS_SESSION_START = "focus_session_start"
    FOCUS_SESSION_END = "focus_session_end"
    WEEKLY_REVIEW_DUE = "weekly_review_due"
    GOAL_MILESTONE = "goal_milestone"
    ROUTINE_REMINDER = "routine_reminder"
    CALENDAR_CONFLICT = "calendar_conflict"


class UnlockRequestStatus(StrEnum):
    PENDING = "pending"
    APPROVED = "approved"
    DENIED = "denied"
    EXPIRED = "expired"


class OverrideStatus(StrEnum):
    ACTIVE = "active"
    EXPIRED = "expired"
    REVOKED = "revoked"


class DevicePlatform(StrEnum):
    LINUX_HUB = "linux_hub"
    TABLET = "tablet"
    IPHONE = "iphone"
    MOBILE = "mobile"
    WEB = "web"


class ScheduleBlockType(StrEnum):
    TASK = "task"
    READING = "reading"
    EXERCISE = "exercise"
    BREAK = "break"
    FREE = "free"
    FOCUS = "focus"
    EVENT = "event"


class MemoryCategory(StrEnum):
    GOAL = "goal"
    ROUTINE = "routine"
    HABIT = "habit"
    BOOK = "book"
    SCHOOL = "school"
    SPORT = "sport"
    BUSINESS = "business"
    PROJECT = "project"
    DEADLINE = "deadline"
    PREFERENCE = "preference"
    FAMILY = "family"


def _enum_in(column_name: str, enum_cls: type[StrEnum]) -> str:
    """Return a SQL IN clause string for a StrEnum class."""
    values = ", ".join(f"'{m.value}'" for m in enum_cls)
    return f"{column_name} IN ({values})"


# ---------------------------------------------------------------------------
# Core tables
# ---------------------------------------------------------------------------
class Household(Base, SyncMixin):
    __tablename__ = "households"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(Text, nullable=False)


class Profile(Base, SyncMixin):
    __tablename__ = "profiles"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(Text, nullable=False)
    display_name: Mapped[str] = mapped_column(Text, nullable=False)
    role: Mapped[str] = mapped_column(String(20), default=UserRole.MEMBER.value, nullable=False)
    avatar_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    timezone: Mapped[str] = mapped_column(String(100), default="America/New_York", nullable=False)
    locale: Mapped[str] = mapped_column(String(10), default="en-US", nullable=False)
    household_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("households.id"), nullable=False
    )

    __table_args__ = (
        CheckConstraint(
            _enum_in("role", UserRole),
            name="ck_profiles_role",
        ),
    ) + sync_table_args()


class HouseholdMember(Base, SyncMixin):
    __tablename__ = "household_members"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    household_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("households.id"), nullable=False
    )
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    role: Mapped[str] = mapped_column(String(20), nullable=False)

    __table_args__ = (
        CheckConstraint(
            _enum_in("role", UserRole),
            name="ck_household_members_role",
        ),
    ) + sync_table_args()


class Device(Base, SyncMixin):
    __tablename__ = "devices"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    name: Mapped[str] = mapped_column(Text, nullable=False)
    platform: Mapped[str] = mapped_column(String(30), nullable=False)
    device_token: Mapped[str | None] = mapped_column(Text, nullable=True)
    last_seen_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    __table_args__ = (
        CheckConstraint(
            _enum_in("platform", DevicePlatform),
            name="ck_devices_platform",
        ),
    ) + sync_table_args()


# ---------------------------------------------------------------------------
# Public beta waitlist
# ---------------------------------------------------------------------------
class WaitlistStatus(StrEnum):
    PENDING = "pending"
    INVITED = "invited"
    ACTIVE = "active"
    UNSUBSCRIBED = "unsubscribed"


class BetaWaitlistEntry(Base):
    """A public beta waitlist signup.

    Written exclusively through the unauthenticated ``POST
    /api/v1/waitlist`` endpoint (see ``presentation/api/v1/waitlist.py``),
    which rate-limits and validates before touching the store. Like
    ``SupportTicket`` this is deliberately NOT a ``SyncMixin`` model:
    waitlist rows never sync to any user's device, and no user ever
    reads them. In production the primary store is Supabase
    (``supabase/migrations/20260915224123_beta_waitlist.sql``) where the
    table sits behind RLS with zero policies — only the hub's
    service-role key can write. This SQLite mirror exists so the same
    service code runs unchanged in development and tests.

    ``email`` uniqueness is enforced case-insensitively on Supabase via
    ``citext``; SQLite has no ``citext`` so the service normalises the
    local-part casing itself (see ``waitlist_service.py``) and the
    column is a plain ``Text`` here.
    """

    __tablename__ = "beta_waitlist"

    name: Mapped[str | None] = mapped_column(String(80), nullable=True)
    preferred_theme: Mapped[str | None] = mapped_column(String(32), nullable=True)

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=func.now(), nullable=False
    )
    status: Mapped[str] = mapped_column(
        String(20), default=WaitlistStatus.PENDING.value, nullable=False
    )
    referral_code: Mapped[str] = mapped_column(Text, nullable=False)
    referred_by: Mapped[str | None] = mapped_column(Text, nullable=True)
    household_id: Mapped[str] = mapped_column(Text, nullable=False, default="default")
    position: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    premium_code: Mapped[str | None] = mapped_column(Text, nullable=True)
    premium_months: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    __table_args__ = (
        CheckConstraint(
            (
                "preferred_theme IS NULL OR preferred_theme IN ('charcoal_sage', "
                "'ivory_forest', 'midnight_lavender')"
            ),
            name="ck_waitlist_theme",
        ),
        UniqueConstraint("email", name="uq_beta_waitlist_email"),
        UniqueConstraint("referral_code", name="uq_beta_waitlist_referral_code"),
        CheckConstraint(
            "status IN ('pending', 'invited', 'active', 'unsubscribed')",
            name="ck_beta_waitlist_status",
        ),
    )


# ---------------------------------------------------------------------------
# Referral codes for waitlist viral loop
# ---------------------------------------------------------------------------
class ReferralCode(Base):
    """Referral code tracking for waitlist viral mechanics.

    Deliberately NOT a SyncMixin — referral codes are server-side mechanics
    that don't sync to user devices.
    """

    __tablename__ = "referral_codes"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    code: Mapped[str] = mapped_column(Text, nullable=False)
    profile_id: Mapped[str] = mapped_column(Text, nullable=False)
    household_id: Mapped[str] = mapped_column(Text, nullable=False, default="default")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=func.now(), nullable=False
    )
    uses_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    __table_args__ = (
        UniqueConstraint("code", name="uq_referral_codes_code"),
        UniqueConstraint("profile_id", "household_id", name="uq_referral_codes_profile_household"),
    )


# ---------------------------------------------------------------------------
# Tasks / productivity
# ---------------------------------------------------------------------------
class Task(Base, SyncMixin):
    __tablename__ = "tasks"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    household_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("households.id"), nullable=False
    )
    owner_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    created_by_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    assigned_to_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    title: Mapped[str] = mapped_column(Text, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    task_type: Mapped[str] = mapped_column(String(30), nullable=False)
    priority: Mapped[str] = mapped_column(
        String(10), default=TaskPriority.MEDIUM.value, nullable=False
    )
    status: Mapped[str] = mapped_column(
        String(20), default=TaskStatus.PENDING.value, nullable=False
    )
    deadline: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    estimated_minutes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    progress_percent: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    recurrence_freq: Mapped[str] = mapped_column(
        String(10), default=RecurrenceFreq.NONE.value, nullable=False
    )
    recurrence_rule: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    parent_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_private_note: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # Optional goal link: a task created from a goal workspace carries
    # the owning goal's id so the goal detail can surface related tasks.
    goal_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("goals.id"), nullable=True
    )

    subtasks: Mapped[list["Subtask"]] = relationship(
        "Subtask", back_populates="task", cascade="all, delete-orphan"
    )

    __table_args__ = (
        CheckConstraint("progress_percent BETWEEN 0 AND 100", name="ck_tasks_progress"),
        CheckConstraint(
            _enum_in("task_type", TaskType),
            name="ck_tasks_task_type",
        ),
        CheckConstraint(
            _enum_in("priority", TaskPriority),
            name="ck_tasks_priority",
        ),
        CheckConstraint(
            _enum_in("status", TaskStatus),
            name="ck_tasks_status",
        ),
        CheckConstraint(
            _enum_in("recurrence_freq", RecurrenceFreq),
            name="ck_tasks_recurrence_freq",
        ),
    ) + sync_table_args()


class Subtask(Base, SyncMixin):
    __tablename__ = "subtasks"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    task_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("tasks.id"), nullable=False
    )
    title: Mapped[str] = mapped_column(Text, nullable=False)
    is_completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    task: Mapped["Task"] = relationship("Task", back_populates="subtasks")


class TaskDependency(Base):
    __tablename__ = "task_dependencies"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    task_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("tasks.id"), nullable=False
    )
    depends_on_task_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("tasks.id"), nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=func.now()
    )

    __table_args__ = (
        CheckConstraint("task_id != depends_on_task_id", name="ck_task_dependency_no_self"),
    )


class TaskAttachment(Base, SyncMixin):
    __tablename__ = "task_attachments"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    task_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("tasks.id"), nullable=False
    )
    file_name: Mapped[str] = mapped_column(Text, nullable=False)
    storage_path: Mapped[str] = mapped_column(Text, nullable=False)
    mime_type: Mapped[str] = mapped_column(Text, nullable=False)
    size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    uploaded_by_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )


# ---------------------------------------------------------------------------
# Calendar
# ---------------------------------------------------------------------------
class CalendarEvent(Base, SyncMixin):
    __tablename__ = "calendar_events"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    household_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("households.id"), nullable=False
    )
    created_by_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    title: Mapped[str] = mapped_column(Text, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    category: Mapped[str] = mapped_column(String(30), nullable=False)
    location: Mapped[str | None] = mapped_column(Text, nullable=True)
    start_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    end_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    is_all_day: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    recurrence_freq: Mapped[str] = mapped_column(
        String(10), default=RecurrenceFreq.NONE.value, nullable=False
    )
    recurrence_rule: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    recurrence_parent_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("calendar_events.id"), nullable=True
    )
    reminder_minutes: Mapped[list[Any] | None] = mapped_column(JSON, nullable=True)
    color: Mapped[str | None] = mapped_column(Text, nullable=True)

    __table_args__ = (
        CheckConstraint(
            _enum_in("category", EventCategory),
            name="ck_calendar_events_category",
        ),
        CheckConstraint(
            _enum_in("recurrence_freq", RecurrenceFreq),
            name="ck_calendar_events_recurrence_freq",
        ),
    ) + sync_table_args()


# ---------------------------------------------------------------------------
# Daily planner
# ---------------------------------------------------------------------------
class DailyPlan(Base, SyncMixin):
    __tablename__ = "daily_plans"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    plan_date: Mapped[date] = mapped_column(Date, nullable=False)
    generated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=func.now()
    )
    ai_model: Mapped[str] = mapped_column(Text, nullable=False)
    summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_manual_override: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)


class ScheduleBlock(Base, SyncMixin):
    __tablename__ = "schedule_blocks"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    daily_plan_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("daily_plans.id"), nullable=False
    )
    block_type: Mapped[str] = mapped_column(String(20), nullable=False)
    title: Mapped[str] = mapped_column(Text, nullable=False)
    start_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    end_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    task_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("tasks.id"), nullable=True
    )
    event_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("calendar_events.id"), nullable=True
    )
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_flexible: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    __table_args__ = (
        CheckConstraint(
            _enum_in("block_type", ScheduleBlockType),
            name="ck_schedule_blocks_block_type",
        ),
    ) + sync_table_args()


# ---------------------------------------------------------------------------
# Reading
# ---------------------------------------------------------------------------
class Book(Base, SyncMixin):
    __tablename__ = "books"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    title: Mapped[str] = mapped_column(Text, nullable=False)
    author: Mapped[str | None] = mapped_column(Text, nullable=True)
    total_pages: Mapped[int] = mapped_column(Integer, nullable=False)
    current_page: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    cover_url: Mapped[str | None] = mapped_column(Text, nullable=True)


class ReadingSession(Base, SyncMixin):
    __tablename__ = "reading_sessions"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    book_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("books.id"), nullable=False
    )
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    start_page: Mapped[int] = mapped_column(Integer, nullable=False)
    end_page: Mapped[int] = mapped_column(Integer, nullable=False)
    pages_read: Mapped[int] = mapped_column(Integer, nullable=False)
    duration_minutes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    session_date: Mapped[date] = mapped_column(Date, nullable=False)


class BookNote(Base, SyncMixin):
    __tablename__ = "book_notes"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    book_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("books.id"), nullable=False
    )
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    page_number: Mapped[int | None] = mapped_column(Integer, nullable=True)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    is_private: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class ReadingStreak(Base, SyncMixin):
    __tablename__ = "reading_streaks"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False, unique=True
    )
    current_streak: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    longest_streak: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    last_read_date: Mapped[date | None] = mapped_column(Date, nullable=True)


# ---------------------------------------------------------------------------
# Focus & screen time
# ---------------------------------------------------------------------------
class FocusSession(Base, SyncMixin):
    __tablename__ = "focus_sessions"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    status: Mapped[str] = mapped_column(
        String(20), default=FocusSessionStatus.ACTIVE.value, nullable=False
    )
    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=func.now()
    )
    ended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    planned_minutes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    task_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("tasks.id"), nullable=True
    )
    ai_triggered: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    interruption_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    # The full completed-session snapshot (plan, distractions, reflection)
    # as the client recorded it. Kept as JSON so the history surface can
    # replay exactly what the user saw without a per-field schema for
    # every UX-only attribute; the typed columns above stay queryable
    # for future analytics. Never fabricated server-side.
    session_payload: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)

    __table_args__ = (
        CheckConstraint(
            _enum_in("status", FocusSessionStatus),
            name="ck_focus_sessions_status",
        ),
    ) + sync_table_args()


class FocusInterruption(Base, SyncMixin):
    __tablename__ = "focus_interruptions"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    focus_session_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("focus_sessions.id"), nullable=False
    )
    source: Mapped[str] = mapped_column(Text, nullable=False)
    source_type: Mapped[str] = mapped_column(String(20), nullable=False)
    occurred_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=func.now()
    )
    duration_seconds: Mapped[int | None] = mapped_column(Integer, nullable=True)


class ScreenTimePolicy(Base, SyncMixin):
    __tablename__ = "screen_time_policies"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    app_identifier: Mapped[str] = mapped_column(Text, nullable=False)
    app_display_name: Mapped[str] = mapped_column(Text, nullable=False)
    daily_limit_minutes: Mapped[int] = mapped_column(Integer, nullable=False)
    earned_minutes: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    used_minutes: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    reset_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    is_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class ScreenTimeUnlockRule(Base, SyncMixin):
    __tablename__ = "screen_time_unlock_rules"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    policy_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("screen_time_policies.id"), nullable=False
    )
    task_type: Mapped[str] = mapped_column(String(30), nullable=False)
    unlock_minutes: Mapped[int] = mapped_column(Integer, nullable=False)
    min_progress_percent: Mapped[int] = mapped_column(Integer, default=100, nullable=False)


class UnlockRequest(Base, SyncMixin):
    __tablename__ = "unlock_requests"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    policy_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("screen_time_policies.id"), nullable=False
    )
    task_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("tasks.id"), nullable=True
    )
    requested_minutes: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(
        String(20), default=UnlockRequestStatus.PENDING.value, nullable=False
    )
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    __table_args__ = (
        CheckConstraint(
            _enum_in("status", UnlockRequestStatus),
            name="ck_unlock_requests_status",
        ),
    ) + sync_table_args()


class EmergencyOverride(Base, SyncMixin):
    __tablename__ = "emergency_overrides"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    policy_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("screen_time_policies.id"), nullable=True
    )
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    granted_minutes: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(
        String(20), default=OverrideStatus.ACTIVE.value, nullable=False
    )
    confirmed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=func.now()
    )
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    __table_args__ = (
        CheckConstraint(
            _enum_in("status", OverrideStatus),
            name="ck_emergency_overrides_status",
        ),
    ) + sync_table_args()


# ---------------------------------------------------------------------------
# Productivity
# ---------------------------------------------------------------------------
class ActivitySnapshot(Base, SyncMixin):
    __tablename__ = "activity_snapshots"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    captured_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=func.now()
    )
    app_name: Mapped[str] = mapped_column(Text, nullable=False)
    window_title: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_idle: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    idle_seconds: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    session_type: Mapped[str | None] = mapped_column(String(20), nullable=True)


class ProductivityReport(Base, SyncMixin):
    __tablename__ = "productivity_reports"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    report_type: Mapped[str] = mapped_column(Text, nullable=False)
    period_start: Mapped[date] = mapped_column(Date, nullable=False)
    period_end: Mapped[date] = mapped_column(Date, nullable=False)
    focus_score: Mapped[float | None] = mapped_column(Numeric(5, 2), nullable=True)
    total_focus_minutes: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_idle_minutes: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    coding_minutes: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    study_minutes: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    reading_minutes: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    top_apps: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    recommendations: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)


# ---------------------------------------------------------------------------
# AI
# ---------------------------------------------------------------------------
class AIConversation(Base, SyncMixin):
    __tablename__ = "ai_conversations"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    title: Mapped[str | None] = mapped_column(Text, nullable=True)


class AIMessage(Base, SyncMixin):
    __tablename__ = "ai_messages"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    conversation_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("ai_conversations.id"), nullable=False
    )
    role: Mapped[str] = mapped_column(String(20), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    model: Mapped[str | None] = mapped_column(Text, nullable=True)
    # ``token_count`` is the total; the two split columns are what
    # ``ConversationService.append_message`` actually writes. They were
    # present in Postgres but missing from this model, and
    # ``coerce_record`` drops keys that are not model columns — so on
    # SQLite these two values were discarded silently while Postgres
    # stored them, and the two stores disagreed on shape.
    token_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    prompt_tokens: Mapped[int | None] = mapped_column(Integer, nullable=True)
    completion_tokens: Mapped[int | None] = mapped_column(Integer, nullable=True)

    __table_args__ = (
        CheckConstraint("role IN ('user', 'assistant', 'system')", name="ck_ai_messages_role"),
    ) + sync_table_args()


class AIMemory(Base, SyncMixin):
    __tablename__ = "ai_memory"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    category: Mapped[str] = mapped_column(String(20), nullable=False)
    key: Mapped[str] = mapped_column(Text, nullable=False)
    value: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    importance: Mapped[int] = mapped_column(Integer, default=5, nullable=False)
    is_archived: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    last_accessed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    __table_args__ = (
        CheckConstraint(
            _enum_in("category", MemoryCategory),
            name="ck_ai_memory_category",
        ),
        CheckConstraint("importance BETWEEN 1 AND 10", name="ck_ai_memory_importance"),
    ) + sync_table_args()


class AISettings(Base, SyncMixin):
    __tablename__ = "ai_settings"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False, unique=True
    )
    active_model: Mapped[str] = mapped_column(Text, nullable=False)
    fallback_models: Mapped[list[Any]] = mapped_column(JSON, default=list, nullable=False)
    temperature: Mapped[float] = mapped_column(Numeric(3, 2), default=0.70, nullable=False)
    max_tokens: Mapped[int] = mapped_column(Integer, default=4096, nullable=False)
    proactive_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    morning_plan_time: Mapped[datetime] = mapped_column(Time, nullable=False)


class AISummary(Base, SyncMixin):
    """Daily / weekly / monthly summary rollups.

    A single table with a ``period_type`` enum (``daily`` /
    ``weekly`` / ``monthly``) keeps cross-period rollups
    homogeneous — a weekly summary can be derived from seven
    daily rows, a monthly from four or five weekly rows, via a
    single SQL ``GROUP BY`` query. The unique constraint on
    ``(profile_id, period_type, period_start)`` enforces that
    per-period summaries are deduped on regeneration.

    Inherits ``SyncMixin`` so summaries are never deleted — they
    are soft-deleted via ``deleted_at`` and the Sync Engine
    replicates the archive to Supabase. The master prompt rule
    "never delete user knowledge automatically — archive instead"
    applies to summaries the same way it applies to memories.
    """

    __tablename__ = "aisummary"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    period_type: Mapped[str] = mapped_column(String(10), nullable=False)
    period_start: Mapped[date] = mapped_column(Date, nullable=False)
    period_end: Mapped[date] = mapped_column(Date, nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    ai_model: Mapped[str] = mapped_column(Text, nullable=False)
    source_message_count: Mapped[int] = mapped_column(Integer, nullable=False)

    __table_args__ = (
        CheckConstraint(
            "period_type IN ('daily', 'weekly', 'monthly')",
            name="ck_aisummary_period_type",
        ),
        # Declared because the class docstring above already promises it:
        # regenerating a period must update one row rather than append a
        # duplicate. Postgres had this constraint; the model did not, so
        # a fresh SQLite database would happily accumulate duplicates.
        UniqueConstraint(
            "profile_id",
            "period_type",
            "period_start",
            name="uq_aisummary_profile_period",
        ),
        Index("ix_aisummary_profile_period", "profile_id", "period_type"),
    ) + sync_table_args()


# ---------------------------------------------------------------------------
# Goals & notifications
# ---------------------------------------------------------------------------
class GoalArea(StrEnum):
    SCHOOL = "school"
    CAREER = "career"
    BUSINESS = "business"
    PERSONAL_GROWTH = "personal_growth"
    LEARNING = "learning"
    HEALTH = "health"
    CREATIVE = "creative"
    CUSTOM = "custom"


class GoalStatus(StrEnum):
    ACTIVE = "active"
    PAUSED = "paused"
    COMPLETED = "completed"
    ARCHIVED = "archived"


class MilestoneStatus(StrEnum):
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"


class Goal(Base, SyncMixin):
    __tablename__ = "goals"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    household_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("households.id"), nullable=False
    )
    title: Mapped[str] = mapped_column(Text, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    motivation: Mapped[str | None] = mapped_column(Text, nullable=True)
    area: Mapped[str] = mapped_column(
        String(40), default=GoalArea.PERSONAL_GROWTH.value, nullable=False
    )
    custom_area_label: Mapped[str | None] = mapped_column(String(100), nullable=True)
    status: Mapped[str] = mapped_column(String(20), default=GoalStatus.ACTIVE.value, nullable=False)
    importance: Mapped[int] = mapped_column(Integer, default=3, nullable=False)
    target_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    progress_percent: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    __table_args__ = (
        CheckConstraint("progress_percent BETWEEN 0 AND 100", name="ck_goals_progress"),
        CheckConstraint("importance BETWEEN 1 AND 5", name="ck_goals_importance"),
        CheckConstraint(_enum_in("area", GoalArea), name="ck_goals_area"),
        CheckConstraint(_enum_in("status", GoalStatus), name="ck_goals_status"),
    ) + sync_table_args()


class Milestone(Base, SyncMixin):
    __tablename__ = "goal_milestones"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    goal_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("goals.id"), nullable=False
    )
    title: Mapped[str] = mapped_column(Text, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    target_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    status: Mapped[str] = mapped_column(
        String(20), default=MilestoneStatus.PENDING.value, nullable=False
    )
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    progress_percent: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    __table_args__ = (
        CheckConstraint("progress_percent BETWEEN 0 AND 100", name="ck_goal_milestones_progress"),
        CheckConstraint(_enum_in("status", MilestoneStatus), name="ck_goal_milestones_status"),
    ) + sync_table_args()


class Notification(Base, SyncMixin):
    __tablename__ = "notifications"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    type: Mapped[str] = mapped_column(String(40), nullable=False)
    title: Mapped[str] = mapped_column(Text, nullable=False)
    body: Mapped[str] = mapped_column(Text, nullable=False)
    data: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    read_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # Delivery channels for this notification
    channels: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    # Scheduled delivery time (for quiet hours delay or batching)
    scheduled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # Priority for delivery ordering
    priority: Mapped[str] = mapped_column(String(20), default="normal", nullable=False)
    # When the notification was actually sent
    sent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # Delivery status
    delivery_status: Mapped[str] = mapped_column(String(20), default="pending", nullable=False)

    __table_args__ = (
        CheckConstraint(
            _enum_in("type", NotificationType),
            name="ck_notifications_type",
        ),
        CheckConstraint(
            "priority IN ('low', 'normal', 'high', 'urgent')",
            name="ck_notifications_priority",
        ),
        CheckConstraint(
            "delivery_status IN ('pending', 'sent', 'failed', 'delivered')",
            name="ck_notifications_delivery_status",
        ),
    ) + sync_table_args()


class NotificationChannel(StrEnum):
    IN_APP = "in_app"
    EMAIL = "email"
    PUSH = "push"
    WEBHOOK = "webhook"


class NotificationPreference(Base, SyncMixin):
    __tablename__ = "notification_preferences"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    notification_type: Mapped[str] = mapped_column(String(40), nullable=False)
    is_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    # Channels this notification type can use (JSON array of channel strings)
    channels: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    # Quiet hours: { "start": "22:00", "end": "07:00", "timezone": "America/New_York" }
    quiet_hours: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    # Batching/digest mode: { "enabled": true, "frequency": "daily", "time": "08:00" }
    batching: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    # Per-type timing override (e.g., "15min_before" for calendar events)
    timing: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=func.now(), onupdate=func.now()
    )

    __table_args__ = (
        CheckConstraint(
            _enum_in("notification_type", NotificationType),
            name="ck_notification_preferences_type",
        ),
    ) + sync_table_args()


class NotificationBatch(Base, SyncMixin):
    """Batched notifications for digest delivery."""

    __tablename__ = "notification_batches"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    batch_key: Mapped[str] = mapped_column(Text, nullable=False)
    notification_type: Mapped[str] = mapped_column(String(40), nullable=False)
    title: Mapped[str] = mapped_column(Text, nullable=False)
    body: Mapped[str] = mapped_column(Text, nullable=False)
    data: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    channels: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    priority: Mapped[str] = mapped_column(String(20), default="normal", nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=func.now()
    )

    __table_args__ = (
        CheckConstraint(
            _enum_in("notification_type", NotificationType),
            name="ck_notification_batches_type",
        ),
        CheckConstraint(
            "priority IN ('low', 'normal', 'high', 'urgent')",
            name="ck_notification_batches_priority",
        ),
    ) + sync_table_args()


class CalendarProvider(StrEnum):
    GOOGLE = "google"
    MICROSOFT = "microsoft"
    CALDAV = "caldav"
    ICS = "ics"


class CalendarConnectionStatus(StrEnum):
    CONNECTED = "connected"
    SYNCING = "syncing"
    SYNC_FAILED = "sync_failed"
    DISCONNECTING = "disconnecting"
    DISCONNECTED = "disconnected"


class CalendarConnection(Base, SyncMixin):
    """External calendar connection (Google, Microsoft, CalDAV, ICS).

    Stores encrypted credentials and sync metadata. Two-way sync:
    - Read: imports external events as calendar_events
    - Write: creates focus sessions as calendar blocks in external calendar
    """

    __tablename__ = "calendar_connections"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    household_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("households.id"), nullable=False
    )
    provider: Mapped[str] = mapped_column(String(20), nullable=False)
    # Encrypted credentials (OAuth tokens for Google/Microsoft, username/password/URL for CalDAV)
    credentials: Mapped[str] = mapped_column(Text, nullable=False)
    # Display name for the connected calendar
    display_name: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Sync configuration
    sync_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    # Read-only vs read-write (for writing focus sessions back)
    read_only: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    # Which external calendars to sync (for providers with multiple calendars)
    external_calendar_ids: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    sync_started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # Last successful sync timestamp
    last_synced_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # Sync status
    status: Mapped[str] = mapped_column(
        String(20), default=CalendarConnectionStatus.CONNECTED.value, nullable=False
    )
    # Error message if last sync failed
    last_error: Mapped[str | None] = mapped_column(Text, nullable=True)

    __table_args__ = (
        CheckConstraint(
            _enum_in("provider", CalendarProvider),
            name="ck_calendar_connections_provider",
        ),
        CheckConstraint(
            _enum_in("status", CalendarConnectionStatus),
            name="ck_calendar_connections_status",
        ),
    ) + sync_table_args()


# ---------------------------------------------------------------------------
# Journal (Phase 5)
# ---------------------------------------------------------------------------


class JournalEntry(Base, SyncMixin):
    """One row per day per profile — the Journal is one continuous notebook.

    The ``UNIQUE (profile_id, entry_date)`` constraint enforces the
    spec rule ("do NOT create multiple notes for the same day") at
    the database layer; ``JournalService.get_or_create_today`` does
    the same at the application layer so a failed upsert does not
    surface as a 500 to the autosave PUT.

    ``content`` is plain markdown TEXT today. ``content_format``
    discriminates the wire shape so a future migration to
    ``content_format = 'blocks'`` (image / audio / handwriting /
    encrypted blocks) can swap the column payload without breaking
    readers. Valid values are pinned by a ``CheckConstraint``.

    ``revision_id`` is the autosave PUT contract: every successful
    PUT bumps ``revision_id`` by exactly 1; a stale PUT whose
    ``revision_id`` is less than the row's current value is rejected
    before the bump so a crashed client never silently overwrites
    the canonical version.

    ``extraction_status`` records the AI extraction pass outcome
    (``pending`` / ``completed`` / ``failed`` / ``skipped``). The
    autosave MUST return 200 even if extraction crashes, so this
    column exists for auditability and retry — application code
    flips ``completed`` after a successful
    ``JournalExtractionPipeline.run`` and ``failed`` after a
    hard exception.

    ``tags`` (JSON, nullable) carries free-form user tagging.
    ``metadata`` (JSON, nullable) carries app extensions (mood,
    weather, location) without further schema work — the master
    prompt forbids deleting user knowledge automatically, so
    metadata is append-only by convention.
    """

    __tablename__ = "journal_entries"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    entry_date: Mapped[date] = mapped_column(Date, nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    content_format: Mapped[str] = mapped_column(String(20), nullable=False, default="markdown")
    revision_id: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    tags: Mapped[list[Any] | None] = mapped_column(JSON, nullable=True)
    # ``entry_metadata`` — renamed from ``metadata`` because the
    # SQLAlchemy :class:`DeclarativeBase` reserves ``metadata`` as
    # the table-MetaData accessor; using it as a column name shadows
    # the registry attribute and fails at import time. SQL column
    # name also ``entry_metadata`` so the table DDL matches the
    # Python attribute, keeping the storage adapter contract
    # uniform.
    entry_metadata: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    extraction_status: Mapped[str] = mapped_column(String(20), nullable=False, default="pending")
    extraction_run_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    __table_args__ = (
        CheckConstraint(
            "content_format IN ('markdown', 'blocks')",
            name="ck_journal_entries_content_format",
        ),
        CheckConstraint(
            "extraction_status IN ('pending', 'completed', 'failed', 'skipped')",
            name="ck_journal_entries_extraction_status",
        ),
        UniqueConstraint("profile_id", "entry_date", name="uq_journal_entries_profile_date"),
    ) + sync_table_args()


# ---------------------------------------------------------------------------
# Settings & sync
# ---------------------------------------------------------------------------
class UserSetting(Base, SyncMixin):
    __tablename__ = "user_settings"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False, unique=True
    )
    settings: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)


class SyncOutbox(Base):
    __tablename__ = "sync_outbox"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    table_name: Mapped[str] = mapped_column(Text, nullable=False)
    record_id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), nullable=False)
    operation: Mapped[str] = mapped_column(String(10), nullable=False)
    payload: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=func.now()
    )
    retry_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    last_error: Mapped[str | None] = mapped_column(Text, nullable=True)
    processed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    __table_args__ = (
        CheckConstraint(
            "operation IN ('insert', 'update', 'delete')",
            name="ck_sync_outbox_operation",
        ),
    )


class SyncCursor(Base):
    __tablename__ = "sync_cursors"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    table_name: Mapped[str] = mapped_column(Text, nullable=False, unique=True)
    last_synced_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    last_sync_version: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=func.now(), onupdate=func.now()
    )


class FocusBlocklist(Base, SyncMixin):
    __tablename__ = "focus_blocklists"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    entry_type: Mapped[str] = mapped_column(String(20), nullable=False)
    pattern: Mapped[str] = mapped_column(Text, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    __table_args__ = (
        CheckConstraint(
            "entry_type IN ('application', 'website', 'category')",
            name="ck_focus_blocklists_entry_type",
        ),
    ) + sync_table_args()


class SupportTicketStatus(StrEnum):
    OPEN = "open"
    CLOSED = "closed"


class SupportTicketCategory(StrEnum):
    GENERAL = "general"
    BUG = "bug"
    PRIVACY = "privacy"
    AI = "ai"
    BILLING = "billing"
    FEATURE = "feature"


class SupportTicket(Base):
    """A customer support ticket.

    Deliberately NOT a ``SyncMixin`` model: tickets travel *to* the
    makers, they never sync to the user's devices, so the sync-metadata
    columns (``sync_status`` / ``sync_version``) would be noise. The
    soft-delete ``deleted_at`` column is also omitted — closing a
    ticket sets ``status`` and ``resolved_at``; deletion is a manual
    admin action.
    """

    __tablename__ = "support_tickets"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=func.now(), onupdate=func.now(), nullable=False
    )
    subject: Mapped[str] = mapped_column(String(120), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    contact: Mapped[str | None] = mapped_column(String(254), nullable=True)
    category: Mapped[str] = mapped_column(
        String(20), default=SupportTicketCategory.GENERAL.value, nullable=False
    )
    status: Mapped[str] = mapped_column(
        String(20), default=SupportTicketStatus.OPEN.value, nullable=False
    )
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    __table_args__ = (
        CheckConstraint(
            "category IN ('general', 'bug', 'privacy', 'ai', 'billing', 'feature')",
            name="ck_support_tickets_category",
        ),
        CheckConstraint(
            "status IN ('open', 'closed')",
            name="ck_support_tickets_status",
        ),
    )


class HealthEntry(Base, SyncMixin):
    __tablename__ = "health_entries"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    household_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("households.id"), nullable=False
    )
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    sleep_hours: Mapped[float | None] = mapped_column(Numeric(4, 2), nullable=True)
    hrv: Mapped[int | None] = mapped_column(Integer, nullable=True)
    readiness: Mapped[int | None] = mapped_column(Integer, nullable=True)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=func.now(), onupdate=func.now(), nullable=False
    )

    __table_args__ = sync_table_args()


# ---------------------------------------------------------------------------
# Habits
# ---------------------------------------------------------------------------


class HabitFrequency(StrEnum):
    DAILY = "daily"
    WEEKLY = "weekly"
    MONTHLY = "monthly"
    CUSTOM = "custom"  # cron expression in custom_rule


class HabitStatus(StrEnum):
    ACTIVE = "active"
    PAUSED = "paused"
    COMPLETED = "completed"  # archived after target achieved
    ARCHIVED = "archived"


class Habit(Base, SyncMixin):
    """A recurring habit with streak tracking, journal linkage, and task integration."""

    __tablename__ = "habits"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    household_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("households.id"), nullable=False
    )
    created_by_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )

    # Core habit definition
    title: Mapped[str] = mapped_column(Text, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    category: Mapped[str] = mapped_column(
        String(30), default="personal", nullable=False
    )  # health, learning, productivity, creative, etc.

    # Frequency & scheduling
    frequency: Mapped[str] = mapped_column(
        String(20), default=HabitFrequency.DAILY.value, nullable=False
    )
    custom_rule: Mapped[str | None] = mapped_column(Text, nullable=True)  # cron for CUSTOM
    target_days: Mapped[int | None] = mapped_column(
        Integer, nullable=True
    )  # e.g., 66 for 66-day challenge
    reminder_time: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    # Status & progress
    status: Mapped[str] = mapped_column(
        String(20), default=HabitStatus.ACTIVE.value, nullable=False
    )
    progress_percent: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    started_at: Mapped[date] = mapped_column(Date, nullable=False, default=func.current_date())
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    # Streak tracking
    current_streak: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    longest_streak: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    last_completed_date: Mapped[date | None] = mapped_column(Date, nullable=True)

    # Linkages
    goal_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("goals.id"), nullable=True
    )
    task_template_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("tasks.id"), nullable=True
    )

    # Journal integration
    journal_entry_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("journal_entries.id"), nullable=True
    )
    auto_journal_prompt: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Metadata
    habit_metadata: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)

    # Relationships
    profile: Mapped["Profile"] = relationship(
        "Profile", foreign_keys=[profile_id], backref="habits"
    )
    household: Mapped["Household"] = relationship("Household", backref="habits")
    creator: Mapped["Profile"] = relationship(
        "Profile", foreign_keys=[created_by_id], backref="created_habits"
    )
    goal: Mapped["Goal | None"] = relationship("Goal", backref="habits")
    task_template: Mapped["Task | None"] = relationship("Task", foreign_keys=[task_template_id])
    journal_entry: Mapped["JournalEntry | None"] = relationship("JournalEntry")

    __table_args__ = (
        CheckConstraint("progress_percent BETWEEN 0 AND 100", name="ck_habits_progress"),
        CheckConstraint(
            "frequency IN ('daily', 'weekly', 'monthly', 'custom')",
            name="ck_habits_frequency",
        ),
        CheckConstraint(
            "status IN ('active', 'paused', 'completed', 'archived')",
            name="ck_habits_status",
        ),
        CheckConstraint(
            (
                "category IN ('health', 'learning', 'productivity', 'creative', "
                "'mindfulness', 'social', 'custom')"
            ),
            name="ck_habits_category",
        ),
    ) + sync_table_args()


class HabitCompletion(Base, SyncMixin):
    """Individual completion record — one row per habit per day."""

    __tablename__ = "habit_completions"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    habit_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("habits.id"), nullable=False
    )
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    completion_date: Mapped[date] = mapped_column(Date, nullable=False)
    completed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=func.now()
    )

    # Optional: link to the task instance created for this completion
    task_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("tasks.id"), nullable=True
    )

    # Optional: note/reflection for this completion (can seed journal)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    mood: Mapped[int | None] = mapped_column(Integer, nullable=True)  # 1-5

    # Relationships
    habit: Mapped["Habit"] = relationship("Habit", backref="completions")
    profile: Mapped["Profile"] = relationship("Profile", backref="habit_completions")
    task: Mapped["Task | None"] = relationship("Task")

    __table_args__ = (
        # One completion per habit per day
        CheckConstraint("mood BETWEEN 1 AND 5", name="ck_habit_completions_mood"),
    ) + sync_table_args()


# ---------------------------------------------------------------------------
# Flexible Routines (replaces Habit Tracking)
# ---------------------------------------------------------------------------


class RoutineStatus(StrEnum):
    ACTIVE = "active"
    PAUSED = "paused"
    COMPLETED = "completed"
    ARCHIVED = "archived"


class RoutineEnergyLevel(StrEnum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    ANY = "any"


class Routine(Base, SyncMixin):
    """A flexible routine with weekly targets — no streaks, no daily pressure.

    Designed for ADHD users, caregivers, parents, high neuroticism, and time-poor users.
    - Weekly targets (e.g., "3x/week") not daily requirements
    - Flexible scheduling: any days count, not fixed Mon/Wed/Fri
    - Energy-aware: link routines to energy levels (low/medium/high/any)
    - ADHD-friendly: body doubling, "just 2 min" minimum duration
    - Recovery-first: missed days don't break anything, just continue
    - Gentle reminders: optional, user-controlled, no push by default
    """

    __tablename__ = "routines"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    household_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("households.id"), nullable=False
    )
    created_by_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )

    # Core routine definition
    title: Mapped[str] = mapped_column(Text, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    category: Mapped[str] = mapped_column(
        String(30), default="custom", nullable=False
    )  # health, learning, productivity, creative, mindfulness, social, custom

    # Flexible scheduling (JSON)
    # {
    #   "target_per_week": 3,           # 1-7 times per week
    #   "preferred_days": [0, 2, 4],    # Optional: Mon/Wed/Fri (0=Mon), null = any days
    #   "energy_level": "any",          # low, medium, high, any
    #   "min_duration_minutes": 2       # ADHD-friendly: just 2 min to count
    # }
    schedule: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)

    # Gentle reminders (JSON) - optional, user-controlled
    # {
    #   "enabled": false,
    #   "time": "09:00",
    #   "timezone": "America/New_York",
    #   "days_before": 0,               # Remind N days before week ends if behind
    #   "gentle_nudge": true            # Soft language, no push by default
    # }
    reminders: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)

    # ADHD-friendly features
    body_doubling_enabled: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    # Linkages
    linked_goal_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("goals.id"), nullable=True
    )

    # Status & metadata
    status: Mapped[str] = mapped_column(
        String(20), default=RoutineStatus.ACTIVE.value, nullable=False
    )
    tags: Mapped[list[Any]] = mapped_column(JSON, default=list, nullable=False)

    # Relationships
    profile: Mapped["Profile"] = relationship(
        "Profile", foreign_keys=[profile_id], backref="routines"
    )
    household: Mapped["Household"] = relationship("Household", backref="routines")
    creator: Mapped["Profile"] = relationship(
        "Profile", foreign_keys=[created_by_id], backref="created_routines"
    )
    linked_goal: Mapped["Goal | None"] = relationship("Goal", backref="routines")

    __table_args__ = (
        CheckConstraint(
            "category IN ('health', 'learning', 'productivity', 'creative', "
            "'mindfulness', 'social', 'custom')",
            name="ck_routines_category",
        ),
        CheckConstraint(
            "status IN ('active', 'paused', 'completed', 'archived')",
            name="ck_routines_status",
        ),
        Index("ix_routines_profile_status", "profile_id", "status"),
        Index("ix_routines_household", "household_id"),
    ) + sync_table_args()


class RoutineCompletion(Base, SyncMixin):
    """Individual completion record — one row per routine per day.

    No streak tracking. Just progress toward weekly target.
    """

    __tablename__ = "routine_completions"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    routine_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("routines.id"), nullable=False
    )
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    completion_date: Mapped[date] = mapped_column(Date, nullable=False)
    completed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=func.now()
    )
    duration_minutes: Mapped[int] = mapped_column(Integer, nullable=False)
    energy_level: Mapped[str] = mapped_column(String(10), nullable=False)  # low, medium, high
    mood: Mapped[int | None] = mapped_column(Integer, nullable=True)  # 1-5
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    body_doubled: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    # Relationships
    routine: Mapped["Routine"] = relationship("Routine", backref="completions")
    profile: Mapped["Profile"] = relationship("Profile", backref="routine_completions")

    __table_args__ = (
        # One completion per routine per day
        Index("ix_routine_completions_routine_date", "routine_id", "completion_date", unique=True),
        Index("ix_routine_completions_profile_date", "profile_id", "completion_date"),
        CheckConstraint(
            "energy_level IN ('low', 'medium', 'high')", name="ck_routine_completions_energy"
        ),
        CheckConstraint("mood BETWEEN 1 AND 5", name="ck_routine_completions_mood"),
    ) + sync_table_args()


# ---------------------------------------------------------------------------
# Hermes — the user's in-app agent
# ---------------------------------------------------------------------------
class AgentTaskStatus(StrEnum):
    """Lifecycle of one instruction the user handed to Hermes.

    ``planning`` — the planner is still turning the goal into steps.
    ``awaiting_approval`` — a plan exists and the user has not yet
    approved it (the default for ``autonomy == 'manual'``).
    ``running`` — steps are executing. ``completed`` / ``failed`` /
    ``cancelled`` are terminal.
    """

    PLANNING = "planning"
    AWAITING_APPROVAL = "awaiting_approval"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


class AgentStepStatus(StrEnum):
    """Lifecycle of a single plan step."""

    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    SKIPPED = "skipped"


class AgentAutonomy(StrEnum):
    """How much rope Hermes gets before it acts.

    ``manual`` — Hermes plans, then waits for an explicit approve.
    ``auto`` — Hermes plans and immediately executes (the approval
    is granted up front, at delegation time). Mutating tools are
    still recorded step-by-step so the run is fully auditable.
    """

    MANUAL = "manual"
    AUTO = "auto"


class AgentTask(Base, SyncMixin):
    """One instruction the user gave to their Hermes agent.

    This is the durable record behind the ``/hermes`` surface: the
    user's goal in plain language, the plan Hermes produced, and the
    terminal outcome. Steps live in ``agent_steps`` (one row each) so
    a run can be replayed and audited without re-querying the model.

    ``household_id`` is nullable because a hub device token may not
    carry one; the task creator's own ``assigned_to_id`` is always the
    profile, so ownership never depends on the household.
    """

    __tablename__ = "agent_tasks"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    household_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("households.id"), nullable=True
    )
    title: Mapped[str] = mapped_column(Text, nullable=False)
    goal: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(
        String(24), default=AgentTaskStatus.PLANNING.value, nullable=False
    )
    autonomy: Mapped[str] = mapped_column(
        String(10), default=AgentAutonomy.MANUAL.value, nullable=False
    )
    plan_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    result_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    model: Mapped[str | None] = mapped_column(Text, nullable=True)
    error: Mapped[str | None] = mapped_column(Text, nullable=True)

    __table_args__ = (
        CheckConstraint(
            _enum_in("status", AgentTaskStatus),
            name="ck_agent_tasks_status",
        ),
        CheckConstraint(
            _enum_in("autonomy", AgentAutonomy),
            name="ck_agent_tasks_autonomy",
        ),
    ) + sync_table_args()


class AgentStep(Base, SyncMixin):
    """One executable step inside an :class:`AgentTask` plan.

    ``arguments`` is the exact JSON the planner emitted for the tool
    call; ``result`` records what the tool returned. Keeping both the
    frozen call and its result means the run history is reproducible
    and the UI can show "Hermes created 3 tasks" without replaying the
    execution.
    """

    __tablename__ = "agent_steps"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    agent_task_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("agent_tasks.id"), nullable=False
    )
    step_index: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    title: Mapped[str] = mapped_column(Text, nullable=False)
    rationale: Mapped[str | None] = mapped_column(Text, nullable=True)
    tool: Mapped[str | None] = mapped_column(Text, nullable=True)
    arguments: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    status: Mapped[str] = mapped_column(
        String(20), default=AgentStepStatus.PENDING.value, nullable=False
    )
    result: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    error: Mapped[str | None] = mapped_column(Text, nullable=True)
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    __table_args__ = (
        CheckConstraint(
            _enum_in("status", AgentStepStatus),
            name="ck_agent_steps_status",
        ),
    ) + sync_table_args()
