"""Reassert the actual model enum constraints without changing allowed values.

The preceding migrations already use these values. Keep this snapshot explicit:
nonexistent columns or invented enum literals must never be imposed on user data.
"""

from alembic import op

revision = "20261025_enum_constraints"
down_revision = "20261025_sync_version_trigger"
branch_labels = None
depends_on = None
CONSTRAINTS = [
    (
        "agent_steps",
        "ck_agent_steps_status",
        "status IN ('pending', 'running', 'completed', 'failed', 'skipped')",
    ),
    ("agent_tasks", "ck_agent_tasks_autonomy", "autonomy IN ('manual', 'auto')"),
    (
        "agent_tasks",
        "ck_agent_tasks_status",
        "status IN ('planning', 'awaiting_approval', 'running', 'completed', 'failed', 'cancelled')",
    ),
    (
        "devices",
        "ck_devices_platform",
        "platform IN ('linux_hub', 'tablet', 'iphone', 'mobile', 'web')",
    ),
    (
        "focus_sessions",
        "ck_focus_sessions_status",
        "status IN ('active', 'paused', 'completed', 'cancelled')",
    ),
    (
        "journal_entries",
        "ck_journal_entries_content_format",
        "content_format IN ('markdown', 'blocks')",
    ),
    (
        "journal_entries",
        "ck_journal_entries_extraction_status",
        "extraction_status IN ('pending', 'completed', 'failed', 'skipped')",
    ),
    (
        "notifications",
        "ck_notifications_type",
        "type IN ('homework', 'reading', 'sports', 'appointment', 'distraction', 'long_session', 'deadline', 'milestone', 'focus', 'system')",
    ),
    ("profiles", "ck_profiles_role", "role IN ('member', 'admin')"),
    ("tasks", "ck_tasks_priority", "priority IN ('low', 'medium', 'high', 'urgent')"),
    (
        "tasks",
        "ck_tasks_recurrence_freq",
        "recurrence_freq IN ('none', 'daily', 'weekly', 'monthly')",
    ),
    ("tasks", "ck_tasks_status", "status IN ('pending', 'in_progress', 'completed', 'cancelled')"),
    (
        "tasks",
        "ck_tasks_task_type",
        "task_type IN ('homework', 'reading', 'business', 'project', 'exercise', 'chore', 'appointment', 'personal')",
    ),
]


def upgrade():
    if op.get_bind().dialect.name == "postgresql":
        for table, name, expression in CONSTRAINTS:
            op.execute(f'ALTER TABLE public."{table}" DROP CONSTRAINT IF EXISTS "{name}"')
            op.create_check_constraint(name, table, expression, schema="public")
        op.execute("NOTIFY pgrst, 'reload schema'")


def downgrade():
    # The previous schema already accepts the same values. Preserve its checks.
    pass
