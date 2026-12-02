"""add focus_sessions.session_payload (completed-session snapshot).

Revision ID: c3f5a8d2e9b1
Revises: 9f41a7c2d3e5
Create Date: 2026-09-07 00:00:00.000000

``focus_sessions`` has always carried queryable columns (status,
started_at, ended_at, planned_minutes, task_id) but no place to store
the rich record the client actually produced — plan details (mode,
ambient, planned outcome), captured distractions, and the completion
reflection. ``session_payload`` stores that full snapshot as JSON so
the history surface replays exactly what the user recorded. The typed
columns remain the queryable projection; the JSON never invents data —
it is a faithful copy of the client's completed session.
"""

import sqlalchemy as sa

from alembic import op

revision: str = "c3f5a8d2e9b1"
down_revision: str | None = "9f41a7c2d3e5"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # render_as_batch=True in env.py keeps SQLite ALTER TABLE safe.
    op.add_column("focus_sessions", sa.Column("session_payload", sa.JSON(), nullable=True))


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    existing_cols = [c["name"] for c in inspector.get_columns("focus_sessions")]
    if "session_payload" in existing_cols:
        op.drop_column("focus_sessions", "session_payload")
