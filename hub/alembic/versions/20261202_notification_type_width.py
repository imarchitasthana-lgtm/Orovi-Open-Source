"""Widen notification type columns to match the current model.

Revision ID: 20261202_notify_width
Revises: 07682fd667c9
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "20261202_notify_width"
down_revision: str | None = "07682fd667c9"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    with op.batch_alter_table("notifications") as batch:
        batch.alter_column("type", existing_type=sa.String(30), type_=sa.String(40))
    with op.batch_alter_table("notification_preferences") as batch:
        batch.alter_column(
            "notification_type", existing_type=sa.String(30), type_=sa.String(40)
        )


def downgrade() -> None:
    with op.batch_alter_table("notification_preferences") as batch:
        batch.alter_column(
            "notification_type", existing_type=sa.String(40), type_=sa.String(30)
        )
    with op.batch_alter_table("notifications") as batch:
        batch.alter_column("type", existing_type=sa.String(40), type_=sa.String(30))
