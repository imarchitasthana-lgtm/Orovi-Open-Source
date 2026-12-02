"""Persist owned product documents without exposing user data through the Data API."""

from alembic import op
import sqlalchemy as sa

revision = "20260930_records"
down_revision = "b30c83deb9d2"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "product_records",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("profile_id", sa.Uuid(), sa.ForeignKey("profiles.id"), nullable=False),
        sa.Column("kind", sa.String(40), nullable=False),
        sa.Column("payload", sa.JSON(), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column("deleted_at", sa.DateTime(timezone=True)),
        sa.Column("sync_version", sa.Integer(), server_default="1", nullable=False),
        sa.Column("sync_status", sa.String(), server_default="pending", nullable=False),
        sa.CheckConstraint(
            "sync_status IN ('synced', 'pending', 'conflict')", name="ck_sync_status"
        ),
    )
    op.create_index("ix_product_records_profile_kind", "product_records", ["profile_id", "kind"])
    if op.get_bind().dialect.name == "postgresql":
        op.execute("ALTER TABLE public.product_records ENABLE ROW LEVEL SECURITY")
        op.execute("REVOKE ALL ON public.product_records FROM anon, authenticated")
        op.execute("GRANT ALL ON public.product_records TO service_role")


def downgrade():
    op.drop_table("product_records")
