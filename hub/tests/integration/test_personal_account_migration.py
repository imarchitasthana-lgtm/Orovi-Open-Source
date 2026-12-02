"""Exercise role conversion against a populated disposable SQLite database."""

import os
import sqlite3
import subprocess
import sys
import uuid
from pathlib import Path


def test_family_records_migrate_without_data_loss(tmp_path):
    path = tmp_path / "migration.db"
    env = {**os.environ, "ALEMBIC_DATABASE_URL": f"sqlite:///{path}"}
    hub = Path(__file__).resolve().parents[2]

    def migrate(revision):
        subprocess.run(
            [sys.executable, "-m", "alembic", "upgrade", revision],
            cwd=hub,
            env=env,
            check=True,
            capture_output=True,
            text=True,
        )

    migrate("20260930_records")
    with sqlite3.connect(path) as db:

        def insert(table, **values):
            columns = db.execute(f"PRAGMA table_info({table})").fetchall()
            for _, name, _, required, default, _ in columns:
                if name in values or not required or default is not None:
                    continue
                values[name] = {
                    "created_at": "2026-09-30 12:00:00",
                    "updated_at": "2026-09-30 12:00:00",
                    "sync_version": 1,
                    "sync_status": "synced",
                }.get(name, 1)
            placeholders = ",".join("?" for _ in values)
            db.execute(
                f"INSERT INTO {table} ({','.join(values)}) VALUES ({placeholders})",
                list(values.values()),
            )

        household = uuid.uuid4().hex
        insert("households", id=household, name="Existing workspace")
        for role in ("parent", "student", "admin"):
            identity = uuid.uuid4().hex
            insert(
                "profiles",
                id=identity,
                email=f"{role}@example.com",
                display_name=role,
                role=role,
                household_id=household,
                timezone="America/New_York",
                locale="en-US",
            )
            insert(
                "household_members",
                id=uuid.uuid4().hex,
                household_id=household,
                profile_id=identity,
                role=role,
            )
            insert(
                "devices",
                id=uuid.uuid4().hex,
                profile_id=identity,
                name=role,
                platform="parent_web",
            )
            insert(
                "notifications",
                id=uuid.uuid4().hex,
                profile_id=identity,
                type="parent_task",
                title="Retained",
                body="Existing notification",
            )
            insert(
                "notification_preferences",
                id=uuid.uuid4().hex,
                profile_id=identity,
                notification_type="parent_task",
            )
    migrate("20260930_personal")
    with sqlite3.connect(path) as db:
        assert db.execute("SELECT role FROM profiles ORDER BY email").fetchall() == [
            ("admin",),
            ("member",),
            ("member",),
        ]
        assert db.execute("SELECT COUNT(*) FROM household_members").fetchone()[0] == 3
        assert db.execute("SELECT DISTINCT platform FROM devices").fetchall() == [("web",)]
        assert db.execute("SELECT DISTINCT type, body FROM notifications").fetchall() == [
            ("system", "Existing notification"),
        ]
        assert db.execute("PRAGMA foreign_key_check").fetchall() == []
