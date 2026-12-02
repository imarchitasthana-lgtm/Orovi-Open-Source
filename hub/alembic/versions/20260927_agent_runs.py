"""add hermes agent tables (agent_tasks, agent_steps)

Revision ID: e1a4b7c9d2f3
Revises: d027a93add4a
Create Date: 2026-09-27 00:00:00.000000

Hermes — the user's in-app agent — needs two durable tables:

* ``agent_tasks`` — one row per instruction the user delegated, plus the
  plan summary, the terminal status, and the outcome.
* ``agent_steps`` — one row per planned step, carrying the frozen tool
  call and its result so a run is fully auditable and replayable.

Both mirror the SQLAlchemy models in
``orovi/infrastructure/database/models/all_models.py`` and are created
idempotently so ``upgrade`` is safe against a database that already has
them (dev SQLite created via ``create_tables``).
"""

from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "e1a4b7c9d2f3"
down_revision: Union[str, None] = "d027a93add4a"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    tables = inspector.get_table_names()

    if "agent_tasks" not in tables:
        op.create_table(
            "agent_tasks",
            sa.Column("id", sa.Uuid(), nullable=False),
            sa.Column("profile_id", sa.Uuid(), nullable=False),
            sa.Column("household_id", sa.Uuid(), nullable=True),
            sa.Column("title", sa.Text(), nullable=False),
            sa.Column("goal", sa.Text(), nullable=False),
            sa.Column("status", sa.String(24), nullable=False, server_default="planning"),
            sa.Column("autonomy", sa.String(10), nullable=False, server_default="manual"),
            sa.Column("plan_summary", sa.Text(), nullable=True),
            sa.Column("result_summary", sa.Text(), nullable=True),
            sa.Column("model", sa.Text(), nullable=True),
            sa.Column("error", sa.Text(), nullable=True),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
            sa.Column("sync_version", sa.Integer(), nullable=False, server_default="1"),
            sa.Column("sync_status", sa.String(20), nullable=False, server_default="pending"),
            sa.ForeignKeyConstraint(["profile_id"], ["profiles.id"]),
            sa.ForeignKeyConstraint(["household_id"], ["households.id"]),
            sa.PrimaryKeyConstraint("id"),
            sa.CheckConstraint(
                "status IN ('planning', 'awaiting_approval', 'running', "
                "'completed', 'failed', 'cancelled')",
                name="ck_agent_tasks_status",
            ),
            sa.CheckConstraint(
                "autonomy IN ('manual', 'auto')",
                name="ck_agent_tasks_autonomy",
            ),
            sa.CheckConstraint(
                "sync_status IN ('synced', 'pending', 'conflict')",
                name="ck_sync_status",
            ),
        )

    if "agent_steps" not in tables:
        op.create_table(
            "agent_steps",
            sa.Column("id", sa.Uuid(), nullable=False),
            sa.Column("agent_task_id", sa.Uuid(), nullable=False),
            sa.Column("step_index", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("title", sa.Text(), nullable=False),
            sa.Column("rationale", sa.Text(), nullable=True),
            sa.Column("tool", sa.Text(), nullable=True),
            sa.Column("arguments", sa.JSON(), nullable=True),
            sa.Column("status", sa.String(20), nullable=False, server_default="pending"),
            sa.Column("result", sa.JSON(), nullable=True),
            sa.Column("error", sa.Text(), nullable=True),
            sa.Column("started_at", sa.DateTime(timezone=True), nullable=True),
            sa.Column("finished_at", sa.DateTime(timezone=True), nullable=True),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
            sa.Column("sync_version", sa.Integer(), nullable=False, server_default="1"),
            sa.Column("sync_status", sa.String(20), nullable=False, server_default="pending"),
            sa.ForeignKeyConstraint(["agent_task_id"], ["agent_tasks.id"]),
            sa.PrimaryKeyConstraint("id"),
            sa.CheckConstraint(
                "status IN ('pending', 'running', 'completed', 'failed', 'skipped')",
                name="ck_agent_steps_status",
            ),
            sa.CheckConstraint(
                "sync_status IN ('synced', 'pending', 'conflict')",
                name="ck_sync_status",
            ),
        )


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    tables = inspector.get_table_names()
    if "agent_steps" in tables:
        op.drop_table("agent_steps")
    if "agent_tasks" in tables:
        op.drop_table("agent_tasks")
