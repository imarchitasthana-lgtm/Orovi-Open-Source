"""add support_tickets (customer support inbox).

Revision ID: 9f41a7c2d3e5
Revises: c7e238f0a1b2
Create Date: 2026-08-18 12:00:00.000000

Support tickets travel *to* the makers: they are written by the app on
the user's machine and read by the support inbox. Unlike every other
table they deliberately carry NO sync metadata (no ``SyncMixin``) —
tickets never sync to devices, so ``sync_status`` / ``sync_version``
would be noise. Closing a ticket sets ``status = 'closed'`` and
``resolved_at``; the row is never soft-deleted through the normal
delete path.
"""

import sqlalchemy as sa

from alembic import op

revision: str = "9f41a7c2d3e5"
down_revision: str | None = "c7e238f0a1b2"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "support_tickets",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("subject", sa.String(length=120), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("contact", sa.String(length=254), nullable=True),
        sa.Column("category", sa.String(length=20), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.Column("resolved_at", sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint("id"),
        sa.CheckConstraint(
            "category IN ('general', 'bug', 'privacy', 'ai', 'billing', 'feature')",
            name="ck_support_tickets_category",
        ),
        sa.CheckConstraint(
            "status IN ('open', 'closed')",
            name="ck_support_tickets_status",
        ),
    )


def downgrade() -> None:
    op.drop_table("support_tickets")
