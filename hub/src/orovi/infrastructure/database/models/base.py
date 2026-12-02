"""SQLAlchemy base model and sync metadata mixin."""

from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    """Declarative base for all Orovi ORM models."""


class SyncMixin:
    """Columns present on every synced table."""

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=func.now(), onupdate=func.now()
    )
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    sync_version: Mapped[int] = mapped_column(default=1, nullable=False)
    sync_status: Mapped[str] = mapped_column(default="pending", nullable=False)


# ---------------------------------------------------------------------------
# Helper to avoid sharing a single CheckConstraint instance across tables.
# ---------------------------------------------------------------------------


def sync_table_args() -> tuple[CheckConstraint, ...]:
    """Return a fresh tuple with the common sync_status check constraint."""
    return (
        CheckConstraint(
            "sync_status IN ('synced', 'pending', 'conflict')",
            name="ck_sync_status",
        ),
    )
