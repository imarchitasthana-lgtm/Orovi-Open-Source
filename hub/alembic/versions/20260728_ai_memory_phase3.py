"""add ai_memory archive + token columns + aisummary table.

Revision ID: b5d3a7c12eff
Revises: de159bc1f854
Create Date: 2026-07-28 00:30:00.000000

Phase 3 (ADR-011 Memory Engine) adds:
* ``is_archived`` boolean to ``ai_memory`` for user-driven archive
  semantics, distinct from ``deleted_at`` (which the Sync Engine
  owns); default retrieval filters ``is_archived = False`` and
  ``deleted_at IS NULL`` so the two never leak.
* ``prompt_tokens`` and ``completion_tokens`` to ``ai_messages`` for
  precise token accounting. The legacy ``token_count`` column
  stays (nullable) as the sum; new code writes both new columns
  plus the legacy column.
* ``aisummary`` table for daily/weekly/monthly rollups; one table,
  ``period_type`` enum (``daily|weekly|monthly`` CheckConstraint).

Audit Note: ``is_archived`` is added as NOT NULL with a server-side
default so existing rows are automatically ``False``. SQLite batch
mode is enabled in env.py.
"""
# ruff: noqa: E501

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "b5d3a7c12eff"
down_revision: str | None = "de159bc1f854"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    with op.batch_alter_table("ai_memory") as batch_op:
        batch_op.add_column(
            sa.Column(
                "is_archived",
                sa.Boolean(),
                nullable=False,
                server_default=sa.text("false"),
            ),
        )

    with op.batch_alter_table("ai_messages") as batch_op:
        batch_op.add_column(sa.Column("prompt_tokens", sa.Integer(), nullable=True))
        batch_op.add_column(sa.Column("completion_tokens", sa.Integer(), nullable=True))

    op.create_table(
        "aisummary",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("profile_id", sa.Uuid(), nullable=False),
        sa.Column("period_type", sa.String(length=10), nullable=False),
        sa.Column("period_start", sa.Date(), nullable=False),
        sa.Column("period_end", sa.Date(), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("ai_model", sa.Text(), nullable=False),
        sa.Column("source_message_count", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("sync_version", sa.Integer(), nullable=False),
        sa.Column("sync_status", sa.String(), nullable=False),
        sa.CheckConstraint(
            "period_type IN ('daily', 'weekly', 'monthly')",
            name="ck_aisummary_period_type",
        ),
        sa.ForeignKeyConstraint(
            ["profile_id"],
            ["profiles.id"],
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "profile_id", "period_type", "period_start", name="uq_aisummary_profile_period"
        ),
    )
    op.create_index("ix_aisummary_profile_period", "aisummary", ["profile_id", "period_type"])


def downgrade() -> None:
    op.drop_index("ix_aisummary_profile_period", table_name="aisummary")
    op.drop_table("aisummary")

    with op.batch_alter_table("ai_messages") as batch_op:
        batch_op.drop_column("completion_tokens")
        batch_op.drop_column("prompt_tokens")

    with op.batch_alter_table("ai_memory") as batch_op:
        batch_op.drop_column("is_archived")
