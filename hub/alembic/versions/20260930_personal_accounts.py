"""Replace family roles and device labels with personal accounts.

Legacy supervision tables and task notes are retained as inert historical
records. This migration does not delete user data or grant family access.
"""

import sqlalchemy as sa

from alembic import op

revision = "20260930_personal"
down_revision = "20260930_records"
branch_labels = None
depends_on = None

NOTIFICATIONS = (
    "homework",
    "reading",
    "sports",
    "appointment",
    "distraction",
    "long_session",
    "deadline",
    "milestone",
    "focus",
    "system",
)
PLATFORMS = ("linux_hub", "tablet", "iphone", "mobile", "web")


def _replace(table, column, constraint, mapping, allowed):
    with op.batch_alter_table(table) as batch:
        batch.drop_constraint(constraint, type_="check")
    for old, new in mapping.items():
        op.execute(
            sa.text(f"UPDATE {table} SET {column} = :new WHERE {column} = :old").bindparams(
                old=old, new=new
            )
        )
    values = ", ".join(f"'{value}'" for value in allowed)
    with op.batch_alter_table(table) as batch:
        batch.create_check_constraint(constraint, f"{column} IN ({values})")


def upgrade():
    for table in ("profiles", "household_members"):
        _replace(
            table,
            "role",
            f"ck_{table}_role",
            {"student": "member", "parent": "member"},
            ("member", "admin"),
        )
    _replace(
        "devices",
        "platform",
        "ck_devices_platform",
        {"parent_web": "web", "parent_mobile": "mobile"},
        PLATFORMS,
    )
    _replace(
        "notifications", "type", "ck_notifications_type", {"parent_task": "system"}, NOTIFICATIONS
    )
    _replace(
        "notification_preferences",
        "notification_type",
        "ck_notification_preferences_type",
        {"parent_task": "system"},
        NOTIFICATIONS,
    )


def downgrade():
    # A downgrade cannot reconstruct which members were guardians. Keep all
    # personal members as ordinary users rather than inventing supervision.
    for table in ("profiles", "household_members"):
        _replace(
            table, "role", f"ck_{table}_role", {"member": "student"}, ("student", "parent", "admin")
        )
    _replace(
        "devices",
        "platform",
        "ck_devices_platform",
        {"web": "parent_web", "mobile": "parent_mobile"},
        ("linux_hub", "tablet", "iphone", "parent_web", "parent_mobile"),
    )
    for table, column, constraint in (
        ("notifications", "type", "ck_notifications_type"),
        ("notification_preferences", "notification_type", "ck_notification_preferences_type"),
    ):
        _replace(table, column, constraint, {}, (*NOTIFICATIONS, "parent_task"))
