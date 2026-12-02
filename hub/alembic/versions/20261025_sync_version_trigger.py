"""Auto-bump sync_version on UPDATE via Postgres trigger."""

from alembic import op

revision = "20261025_sync_version_trigger"
down_revision = "20261003_task_workflows"
branch_labels = None
depends_on = None

# Tables that have SyncMixin (from all_models.py)
SYNC_TABLES = [
    "activity_snapshots",
    "agent_steps",
    "agent_tasks",
    "ai_conversations",
    "ai_memory",
    "ai_messages",
    "ai_settings",
    "aisummary",
    "book_notes",
    "books",
    "calendar_events",
    "daily_plans",
    "devices",
    "emergency_overrides",
    "focus_blocklists",
    "focus_interruptions",
    "focus_sessions",
    "goal_milestones",
    "goals",
    "habit_completions",
    "habits",
    "health_entries",
    "household_members",
    "households",
    "journal_entries",
    "notifications",
    "product_records",
    "productivity_reports",
    "profiles",
    "reading_sessions",
    "reading_streaks",
    "schedule_blocks",
    "screen_time_policies",
    "screen_time_unlock_rules",
    "subtasks",
    "task_attachments",
    "tasks",
    "unlock_requests",
    "user_settings",
]

TRIGGER_FUNCTION = r"""
CREATE OR REPLACE FUNCTION public.bump_sync_version()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
    -- Only bump sync_version and updated_at if they haven't been explicitly set
    -- in the UPDATE statement (i.e., NEW.sync_version = OLD.sync_version).
    IF NEW.sync_version = OLD.sync_version THEN
        NEW.sync_version = OLD.sync_version + 1;
    END IF;
    IF NEW.updated_at = OLD.updated_at THEN
        NEW.updated_at = now();
    END IF;
    -- Always mark as pending sync on any UPDATE
    NEW.sync_status = 'pending';
    RETURN NEW;
END $$;
"""

DROP_FUNCTION = r"""
DROP FUNCTION IF EXISTS public.bump_sync_version();
"""

CREATE_TRIGGERS = "\n".join(
    f"""
CREATE TRIGGER bump_sync_version_{table}
BEFORE UPDATE ON public.{table}
FOR EACH ROW EXECUTE FUNCTION public.bump_sync_version();
"""
    for table in SYNC_TABLES
)

DROP_TRIGGERS = "\n".join(
    f"DROP TRIGGER IF EXISTS bump_sync_version_{table} ON public.{table};" for table in SYNC_TABLES
)

SQL = f"{TRIGGER_FUNCTION}\n{CREATE_TRIGGERS}"


def upgrade():
    if op.get_bind().dialect.name == "postgresql":
        op.execute(SQL)
        op.execute("NOTIFY pgrst, 'reload schema';")


def downgrade():
    if op.get_bind().dialect.name == "postgresql":
        op.execute(DROP_TRIGGERS)
        op.execute(DROP_FUNCTION)
