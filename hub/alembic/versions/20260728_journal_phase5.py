"""add journal_entries + journal_entries_fts (Phase 5 Journal feature).

Revision ID: c7e238f0a1b2
Revises: b5d3a7c12eff
Create Date: 2026-07-28 18:00:00.000000

Phase 5 introduces structured journal persistence backed by SQLite FTS5.

* ``journal_entries`` — one row per day per profile, enforced by
  ``UNIQUE (profile_id, entry_date)`` so the spec rule
  ("do NOT create multiple notes for the same day") holds at the
  database layer, not only at the application layer. Carries the
  ``revision_id`` column the autosave PUT contract depends on:
  every successful full-PUT bumps ``revision_id`` by one, and a
  stale PUT (older ``revision_id`` than the row's current value)
  is rejected with a 409 so the client retries with the canonical
  revision.
* ``content`` is plain markdown TEXT today. A
  ``content_format`` discriminator column defaults to
  ``'markdown'`` so a future migration to
  ``content_format = 'blocks'`` can swap the wire shape without
  breaking existing readers. This is the explicit
  forward-compatibility hook for the spec's "structured text"
  requirement and for future block types
  (image / audio / handwriting / encrypted).
* ``extraction_status`` records the AI extraction pass outcome
  (``pending`` / ``completed`` / ``failed``) — the autosave must
  return 200 even if extraction crashes, so the column exists for
  auditability and retry.
* ``tags`` (``JSON``, nullable) carries free-form user tagging;
  ``metadata`` (``JSON``, nullable) carries app-level extensions
  (mood, weather, location) without further schema work.

Index strategy:

* ``journal_entries`` is small (one row per day) so a normal
  ``UNIQUE`` on ``(profile_id, entry_date)`` plus a plain
  ``idx_journal_entries_profile_date`` is enough.
* Search is internal-content FTS5 via ``journal_entries_fts``.
  Triggers keep the index in sync on every INSERT / UPDATE /
  DELETE; the trigger layer is the source of truth, the
  application does not write to ``journal_entries_fts``
  directly.

Downgrade ordering (important reverse of upgrade):

1. Drop the DELETE trigger first (it would otherwise fire on
   rows removed during the table drop and try to mutate an
   already-half-dropped FTS virtual table).
2. Drop the UPDATE and INSERT triggers.
3. Drop the FTS virtual table.
4. Drop the base ``journal_entries`` table (its
   ``UNIQUE (profile_id, entry_date)`` constraint and FK to
   ``profiles.id`` go away cleanly here).
"""
# ruff: noqa: E501

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "c7e238f0a1b2"
down_revision: str | None = "b5d3a7c12eff"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # Skip FTS5 on PostgreSQL — it's SQLite-specific.
    # Supabase uses tsvector for full-text search (handled separately).
    bind = op.get_bind()
    is_sqlite = bind.dialect.name == "sqlite"

    op.create_table(
        "journal_entries",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("profile_id", sa.Uuid(), nullable=False),
        sa.Column("entry_date", sa.Date(), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        # Discriminator for the wire format. Today only
        # 'markdown' is recognised; future block-based content
        # (image / audio / handwriting / encrypted) will set
        # ``content_format = 'blocks'`` without further schema
        # migration.
        sa.Column(
            "content_format",
            sa.String(length=20),
            nullable=False,
            server_default=sa.text("'markdown'"),
        ),
        # Monotonically increasing per ``(profile_id, entry_date)``.
        # Every successful PUT bumps by exactly 1; stale PUTs are
        # rejected before the bump so a crashed client never
        # silently overwrites the canonical version.
        sa.Column(
            "revision_id",
            sa.BigInteger(),
            nullable=False,
            server_default=sa.text("1"),
        ),
        sa.Column("tags", sa.JSON(), nullable=True),
        sa.Column("entry_metadata", sa.JSON(), nullable=True),
        sa.Column(
            "extraction_status",
            sa.String(length=20),
            nullable=False,
            server_default=sa.text("'pending'"),
        ),
        sa.Column("extraction_run_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("sync_version", sa.Integer(), nullable=False),
        sa.Column("sync_status", sa.String(), nullable=False),
        sa.CheckConstraint(
            "content_format IN ('markdown', 'blocks')",
            name="ck_journal_entries_content_format",
        ),
        sa.CheckConstraint(
            "extraction_status IN ('pending', 'completed', 'failed', 'skipped')",
            name="ck_journal_entries_extraction_status",
        ),
        sa.CheckConstraint(
            "sync_status IN ('synced', 'pending', 'conflict')",
            name="ck_sync_status",
        ),
        sa.ForeignKeyConstraint(
            ["profile_id"],
            ["profiles.id"],
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("profile_id", "entry_date", name="uq_journal_entries_profile_date"),
    )
    op.create_index(
        "ix_journal_entries_profile_date",
        "journal_entries",
        ["profile_id", "entry_date"],
    )

    # FTS5 virtual table mirrors (entry_id, date, content). Internal
    # content — we keep the FTS rows in their own table rather than
    # using ``content='journal_entries' content_rowid='id'`` because
    # our PK is UUID and FTS5's external-content mode wants an
    # INTEGER rowid mapping that would force a redundant
    # ``journal_entries_rowid INTEGER UNIQUE`` column on the base
    # table. The trigger layer below keeps the two in sync at
    # negligible write cost (FTS5 row count equals journal_entries
    # row count).
    if is_sqlite:
        op.execute(
            """
            CREATE VIRTUAL TABLE journal_entries_fts USING fts5(
                entry_id UNINDEXED,
                date UNINDEXED,
                content,
                tokenize='porter unicode61'
            )
            """
        )

        # ``AFTER INSERT`` — every new row seeds its FTS mirror.
        op.execute(
            """
            CREATE TRIGGER journal_fts_insert AFTER INSERT ON journal_entries BEGIN
                INSERT INTO journal_entries_fts(entry_id, date, content)
                VALUES (new.id, new.entry_date, new.content);
            END;
            """
        )

        # ``AFTER UPDATE`` — content changes invalidate the old FTS row,
        # so we delete-then-insert rather than upserting. Cheap because
        # the typical autosave cadence updates existing rows thousands
        # of times per long session; UPDATE FTS throughput is well
        # below the SQLite latency budget at that scale.
        op.execute(
            """
            CREATE TRIGGER journal_fts_update AFTER UPDATE ON journal_entries BEGIN
                DELETE FROM journal_entries_fts WHERE entry_id = old.id;
                INSERT INTO journal_entries_fts(entry_id, date, content)
                VALUES (new.id, new.entry_date, new.content);
            END;
            """
        )

        # ``AFTER DELETE`` — purges the FTS mirror. Note: NOT a soft
        # delete filter; the Sync Engine treats ``deleted_at`` as the
        # canonical soft-delete signal and the base table's existing
        # sync_mixin handles ``list`` filtering on read.
        op.execute(
            """
            CREATE TRIGGER journal_fts_delete AFTER DELETE ON journal_entries BEGIN
                DELETE FROM journal_entries_fts WHERE entry_id = old.id;
            END;
            """
        )


def downgrade() -> None:
    # Reverse the upgrade ordering: triggers first (they reference
    # the FTS virtual table), then the FTS virtual table, then
    # the base table. SQLite would auto-drop the triggers when the
    # base table is dropped, but doing it explicitly is robust
    # against running the downgrade partially.
    bind = op.get_bind()
    is_sqlite = bind.dialect.name == "sqlite"

    if is_sqlite:
        op.execute("DROP TRIGGER IF EXISTS journal_fts_delete")
        op.execute("DROP TRIGGER IF EXISTS journal_fts_update")
        op.execute("DROP TRIGGER IF EXISTS journal_fts_insert")
        op.execute("DROP TABLE IF EXISTS journal_entries_fts")

    op.drop_index("ix_journal_entries_profile_date", table_name="journal_entries")
    op.drop_table("journal_entries")
