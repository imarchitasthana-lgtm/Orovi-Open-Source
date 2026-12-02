"""Keep names and colour votes with waitlist entries."""

from alembic import op
import sqlalchemy as sa

revision = "20260930_waitlist_votes"
down_revision = "20260930_personal"
branch_labels = None
depends_on = None


def upgrade():
    inspector = sa.inspect(op.get_bind())
    columns = {column["name"] for column in inspector.get_columns("beta_waitlist")}
    if "preferred_theme" in columns:
        return  # Supabase SQL migration already applied.
    with op.batch_alter_table("beta_waitlist") as batch:
        batch.add_column(sa.Column("name", sa.String(80), nullable=True))
        batch.add_column(sa.Column("preferred_theme", sa.String(32), nullable=True))
        batch.create_check_constraint(
            "ck_waitlist_theme",
            "preferred_theme IS NULL OR preferred_theme IN ('charcoal_sage', 'ivory_forest', 'midnight_lavender')",
        )


def downgrade():
    with op.batch_alter_table("beta_waitlist") as batch:
        batch.drop_constraint("ck_waitlist_theme", type_="check")
        batch.drop_column("preferred_theme")
        batch.drop_column("name")
