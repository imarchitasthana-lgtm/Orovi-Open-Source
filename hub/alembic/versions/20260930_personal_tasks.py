"""Allow the personal task category already offered by the app."""

from alembic import op

revision = "20260930_personal_tasks"
down_revision = "20260930_waitlist_votes"
branch_labels = None
depends_on = None


def _constraint(values):
    with op.batch_alter_table("tasks") as batch:
        batch.drop_constraint("ck_tasks_task_type", type_="check")
        batch.create_check_constraint("ck_tasks_task_type", f"task_type IN ({values})")


def upgrade():
    _constraint(
        "'homework', 'reading', 'business', 'project', 'exercise', 'chore', 'appointment', 'personal'"
    )
    if op.get_bind().dialect.name == "postgresql":
        op.execute("NOTIFY pgrst, 'reload schema'")


def downgrade():
    # Preserve tasks while mapping their category to one older clients understand.
    op.execute("UPDATE tasks SET task_type = 'project' WHERE task_type = 'personal'")
    _constraint("'homework', 'reading', 'business', 'project', 'exercise', 'chore', 'appointment'")
