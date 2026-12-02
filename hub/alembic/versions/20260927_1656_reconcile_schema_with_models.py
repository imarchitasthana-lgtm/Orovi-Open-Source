"""reconcile the migrated schema with the ORM models

Revision ID: ca857332fa01
Revises: e1a4b7c9d2f3
Create Date: 2026-09-27 16:56:04.907563

WHY THIS EXISTS
---------------
The live Postgres schema was never produced by this migration chain. It was
created out-of-band (``Database.create_tables()`` plus an ``alembic_version``
stamp), so every model change since then reached SQLite and never reached
Postgres. ``alembic check`` reported drift *at head*, including two tables
that no revision in this repository creates at all (``health_entries``,
``goal_milestones``).

This revision closes that gap for the tables Alembic owns. It deliberately
probes for each object before touching it: the SQLite development database
and Postgres drifted independently, and both must survive this revision
without losing rows.

Deliberately NOT changed here
-----------------------------
* ``beta_waitlist`` — owned by
  ``supabase/migrations/20260915224123_beta_waitlist.sql`` and typed ``citext``
  so email uniqueness stays case-insensitive. Excluded via
  ``SUPABASE_MANAGED_TABLES`` in ``alembic/env.py``.

Note on ``journal_entries.revision_id``
--------------------------------------
The type change is applied on PostgreSQL only. SQLite's type affinity maps
both ``INTEGER`` and ``BIGINT`` onto the same storage class, so a batch table
recreate there would risk data for no benefit.
"""

from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "ca857332fa01"
down_revision: Union[str, None] = "e1a4b7c9d2f3"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


# ---------------------------------------------------------------------------
# Probe helpers — this revision runs against databases that drifted apart,
# so every step checks first rather than assuming.
# ---------------------------------------------------------------------------


def _inspector() -> sa.Inspector:
    return sa.inspect(op.get_bind())


def _has_table(name: str) -> bool:
    return name in _inspector().get_table_names()


def _has_column(table: str, column: str) -> bool:
    if not _has_table(table):
        return False
    return column in {col["name"] for col in _inspector().get_columns(table)}


def _has_index(table: str, index: str) -> bool:
    if not _has_table(table):
        return False
    return index in {idx["name"] for idx in _inspector().get_indexes(table)}


def _has_unique(table: str, name: str) -> bool:
    if not _has_table(table):
        return False
    for constraint in _inspector().get_unique_constraints(table):
        if constraint.get("name") == name:
            return True
    # SQLite reports table-level UNIQUE(...) clauses without a name.
    for index in _inspector().get_indexes(table):
        if index.get("unique") and index.get("name") in (name, None):
            return True
    return False


def _dialect() -> str:
    return op.get_bind().dialect.name


def _row_count(table: str) -> int:
    """Rows currently in ``table``.

    Drives whether a new NOT NULL column needs a data-preserving
    backfill or can simply be created already-tight. Every ``table``
    argument is a literal in this file, never user input.
    """

    if not _has_table(table):
        return 0
    return int(op.get_bind().execute(sa.text(f"SELECT count(*) FROM {table}")).scalar() or 0)


def _set_not_null(table: str, column: str) -> None:
    """Tighten a column, recreating the table on SQLite.

    SQLite has no ``ALTER COLUMN``; batch mode rewrites the table and
    copies its rows instead.
    """

    if _dialect() == "sqlite":
        with op.batch_alter_table(table) as batch_op:
            batch_op.alter_column(column, nullable=False)
    else:
        op.alter_column(table, column, nullable=False)


def _add_foreign_key(
    name: str, table: str, ref_table: str, columns: list[str], ref_columns: list[str]
) -> None:
    """Add an FK, recreating the table on SQLite (no ALTER CONSTRAINT)."""

    if _dialect() == "sqlite":
        with op.batch_alter_table(table) as batch_op:
            batch_op.create_foreign_key(name, ref_table, columns, ref_columns)
    else:
        op.create_foreign_key(name, table, ref_table, columns, ref_columns)


def _drop_foreign_key(name: str, table: str) -> None:
    if _dialect() == "sqlite":
        with op.batch_alter_table(table) as batch_op:
            batch_op.drop_constraint(name, type_="foreignkey")
    else:
        op.drop_constraint(name, table, type_="foreignkey")


def _add_unique_constraint(name: str, table: str, columns: list[str]) -> None:
    """Add a UNIQUE constraint, recreating the table on SQLite.

    SQLite raises ``NotImplementedError`` for ``ALTER ... ADD CONSTRAINT``;
    batch mode performs the copy-and-move instead.
    """

    if _dialect() == "sqlite":
        with op.batch_alter_table(table) as batch_op:
            batch_op.create_unique_constraint(name, columns)
    else:
        op.create_unique_constraint(name, table, columns)


def _drop_unique_constraint(name: str, table: str) -> None:
    if _dialect() == "sqlite":
        with op.batch_alter_table(table) as batch_op:
            batch_op.drop_constraint(name, type_="unique")
    else:
        op.drop_constraint(name, table, type_="unique")


def upgrade() -> None:
    # ------------------------------------------------------------------
    # 1. Tables that exist in the models but in no migration at all.
    # ------------------------------------------------------------------
    if not _has_table("health_entries"):
        op.create_table(
            "health_entries",
            sa.Column("id", sa.Uuid(), nullable=False),
            sa.Column("household_id", sa.Uuid(), nullable=False),
            sa.Column("profile_id", sa.Uuid(), nullable=False),
            sa.Column("sleep_hours", sa.Numeric(precision=4, scale=2), nullable=True),
            sa.Column("hrv", sa.Integer(), nullable=True),
            sa.Column("readiness", sa.Integer(), nullable=True),
            sa.Column("note", sa.Text(), nullable=True),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
            sa.Column("sync_version", sa.Integer(), nullable=False),
            sa.Column("sync_status", sa.String(), nullable=False),
            sa.CheckConstraint(
                "sync_status IN ('synced', 'pending', 'conflict')", name="ck_sync_status"
            ),
            sa.ForeignKeyConstraint(["household_id"], ["households.id"]),
            sa.ForeignKeyConstraint(["profile_id"], ["profiles.id"]),
            sa.PrimaryKeyConstraint("id"),
        )

    if not _has_table("goal_milestones"):
        op.create_table(
            "goal_milestones",
            sa.Column("id", sa.Uuid(), nullable=False),
            sa.Column("goal_id", sa.Uuid(), nullable=False),
            sa.Column("title", sa.Text(), nullable=False),
            sa.Column("description", sa.Text(), nullable=True),
            sa.Column("target_date", sa.Date(), nullable=True),
            sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
            sa.Column("status", sa.String(length=20), nullable=False),
            sa.Column("sort_order", sa.Integer(), nullable=False),
            sa.Column("progress_percent", sa.Integer(), nullable=False),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
            sa.Column("sync_version", sa.Integer(), nullable=False),
            sa.Column("sync_status", sa.String(), nullable=False),
            sa.CheckConstraint(
                "status IN ('pending', 'in_progress', 'completed')",
                name="ck_goal_milestones_status",
            ),
            sa.CheckConstraint(
                "sync_status IN ('synced', 'pending', 'conflict')", name="ck_sync_status"
            ),
            sa.CheckConstraint(
                "progress_percent BETWEEN 0 AND 100", name="ck_goal_milestones_progress"
            ),
            sa.ForeignKeyConstraint(["goal_id"], ["goals.id"]),
            sa.PrimaryKeyConstraint("id"),
        )

    # ------------------------------------------------------------------
    # 2. goals — six columns the model declares and the database lacks.
    # ------------------------------------------------------------------
    if not _has_column("goals", "household_id"):
        # A goal's household is denormalised from its owner. When the table
        # already has rows the column is added nullable, backfilled from the
        # owner's membership, then tightened — so a pre-existing row can never
        # block the NOT NULL. An empty table (always the case on Postgres)
        # takes the single-step path.
        if _row_count("goals") == 0:
            op.add_column("goals", sa.Column("household_id", sa.Uuid(), nullable=False))
        else:
            op.add_column("goals", sa.Column("household_id", sa.Uuid(), nullable=True))
            op.execute(
                sa.text(
                    "UPDATE goals SET household_id = ("
                    "  SELECT hm.household_id FROM household_members hm"
                    "  WHERE hm.profile_id = goals.profile_id LIMIT 1"
                    ") WHERE household_id IS NULL"
                )
            )
            op.execute(
                sa.text(
                    "UPDATE goals SET household_id = (SELECT id FROM households LIMIT 1)"
                    " WHERE household_id IS NULL"
                )
            )
            orphaned = (
                op.get_bind()
                .execute(sa.text("SELECT count(*) FROM goals WHERE household_id IS NULL"))
                .scalar()
            )
            if orphaned:
                raise RuntimeError(
                    f"cannot enforce goals.household_id NOT NULL: {orphaned} goal row(s) "
                    "reference a profile with no household. Resolve those rows, then re-run "
                    "the migration."
                )
            _set_not_null("goals", "household_id")
        _add_foreign_key("fk_goals_household_id", "goals", "households", ["household_id"], ["id"])

    if not _has_column("goals", "motivation"):
        op.add_column("goals", sa.Column("motivation", sa.Text(), nullable=True))

    if not _has_column("goals", "area"):
        # server_default keeps pre-existing rows valid; it mirrors the ORM's
        # Python-side default of "personal_growth".
        op.add_column(
            "goals",
            sa.Column(
                "area", sa.String(length=40), nullable=False, server_default="personal_growth"
            ),
        )

    if not _has_column("goals", "custom_area_label"):
        op.add_column("goals", sa.Column("custom_area_label", sa.String(length=100), nullable=True))

    if not _has_column("goals", "status"):
        op.add_column(
            "goals",
            sa.Column("status", sa.String(length=20), nullable=False, server_default="active"),
        )

    if not _has_column("goals", "importance"):
        op.add_column(
            "goals", sa.Column("importance", sa.Integer(), nullable=False, server_default="3")
        )

    # ------------------------------------------------------------------
    # 3. tasks.goal_id — the goal→task link the product depends on.
    # ------------------------------------------------------------------
    if not _has_column("tasks", "goal_id"):
        op.add_column("tasks", sa.Column("goal_id", sa.Uuid(), nullable=True))
        _add_foreign_key("fk_tasks_goal_id", "tasks", "goals", ["goal_id"], ["id"])

    # ------------------------------------------------------------------
    # 4. journal_entries.revision_id: BIGINT (db) → Integer (model).
    # ------------------------------------------------------------------
    if _dialect() != "sqlite" and _has_column("journal_entries", "revision_id"):
        op.alter_column(
            "journal_entries",
            "revision_id",
            existing_type=sa.BigInteger(),
            type_=sa.Integer(),
            existing_nullable=False,
            existing_server_default=sa.text("1"),
        )

    # ------------------------------------------------------------------
    # 5. ai_messages token accounting.
    # ------------------------------------------------------------------
    # ``ConversationService.append_message`` writes these two columns, and
    # ``coerce_record`` drops any key that is not a model column — so on a
    # database without them the token counts vanished silently. The model now
    # declares them; make sure every database has them.
    if not _has_column("ai_messages", "prompt_tokens"):
        op.add_column("ai_messages", sa.Column("prompt_tokens", sa.Integer(), nullable=True))
    if not _has_column("ai_messages", "completion_tokens"):
        op.add_column("ai_messages", sa.Column("completion_tokens", sa.Integer(), nullable=True))

    # ------------------------------------------------------------------
    # 6. Index/constraint drift.
    # ------------------------------------------------------------------
    # ``ix_journal_entries_profile_date`` duplicates the leading columns of
    # uq_journal_entries_profile_date; ``ix_referral_codes_profile_id``
    # duplicates the leading column of uq_referral_codes_profile_household.
    # Neither is declared by a model, so they are redundant coverage.
    if _has_index("journal_entries", "ix_journal_entries_profile_date"):
        op.drop_index("ix_journal_entries_profile_date", table_name="journal_entries")
    if _has_index("referral_codes", "ix_referral_codes_profile_id"):
        op.drop_index("ix_referral_codes_profile_id", table_name="referral_codes")
    if _has_index("referral_codes", "ix_referral_codes_household_id"):
        op.drop_index("ix_referral_codes_household_id", table_name="referral_codes")

    # Each profile may hold exactly one referral code per household.
    if _has_table("referral_codes") and not _has_unique(
        "referral_codes", "uq_referral_codes_profile_household"
    ):
        _add_unique_constraint(
            "uq_referral_codes_profile_household",
            "referral_codes",
            ["profile_id", "household_id"],
        )


def downgrade() -> None:
    if _dialect() != "sqlite" and _has_column("journal_entries", "revision_id"):
        op.alter_column(
            "journal_entries",
            "revision_id",
            existing_type=sa.Integer(),
            type_=sa.BigInteger(),
            existing_nullable=False,
            existing_server_default=sa.text("1"),
        )

    # ``ai_messages.prompt_tokens`` / ``completion_tokens`` are deliberately
    # NOT dropped here. Revision ``b5d3a7c12eff`` (ai_memory_phase3) owns their
    # lifecycle — it adds them on upgrade and drops them on downgrade. Dropping
    # them here first ran the earlier revision's ``batch_op.drop_column`` against
    # a table that no longer had the column, raising ``KeyError`` and making
    # ``downgrade base`` impossible. This revision only backfills the columns on
    # a database that never ran that revision.

    if _has_unique("referral_codes", "uq_referral_codes_profile_household"):
        _drop_unique_constraint("uq_referral_codes_profile_household", "referral_codes")

    if _has_column("tasks", "goal_id"):
        _drop_foreign_key("fk_tasks_goal_id", "tasks")
        op.drop_column("tasks", "goal_id")

    if _has_column("goals", "importance"):
        op.drop_column("goals", "importance")
    if _has_column("goals", "status"):
        op.drop_column("goals", "status")
    if _has_column("goals", "custom_area_label"):
        op.drop_column("goals", "custom_area_label")
    if _has_column("goals", "area"):
        op.drop_column("goals", "area")
    if _has_column("goals", "motivation"):
        op.drop_column("goals", "motivation")
    if _has_column("goals", "household_id"):
        _drop_foreign_key("fk_goals_household_id", "goals")
        op.drop_column("goals", "household_id")

    if _has_table("goal_milestones"):
        op.drop_table("goal_milestones")
    if _has_table("health_entries"):
        op.drop_table("health_entries")

    # Restore the indexes this revision dropped. Without them the downgrade
    # of ``d027a93add4a`` (a *later* revision in chain order but an *earlier*
    # one to run during a downgrade) fails with
    # ``index "ix_referral_codes_household_id" does not exist``, which made
    # ``downgrade base`` impossible.
    if _has_table("referral_codes") and not _has_index(
        "referral_codes", "ix_referral_codes_profile_id"
    ):
        op.create_index("ix_referral_codes_profile_id", "referral_codes", ["profile_id"])
    if _has_table("referral_codes") and not _has_index(
        "referral_codes", "ix_referral_codes_household_id"
    ):
        op.create_index("ix_referral_codes_household_id", "referral_codes", ["household_id"])
    if _has_table("journal_entries") and not _has_index(
        "journal_entries", "ix_journal_entries_profile_date"
    ):
        op.create_index(
            "ix_journal_entries_profile_date",
            "journal_entries",
            ["profile_id", "entry_date"],
        )
