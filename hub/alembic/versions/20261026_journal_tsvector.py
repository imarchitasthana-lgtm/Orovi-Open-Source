"""Add Postgres tsvector + GIN index for journal_entries search parity with SQLite FTS5."""

from alembic import op

revision = "20261026_journal_tsvector"
down_revision = "20261025_enum_constraints"
branch_labels = None
depends_on = None

TSVECTOR_COLUMN = "content_tsv"
TRIGGER_FUNCTION = r"""
CREATE OR REPLACE FUNCTION public.journal_entries_tsvector_update()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
    NEW.content_tsv :=
        to_tsvector('english', COALESCE(NEW.content, ''));
    RETURN NEW;
END $$;
"""

CREATE_TRIGGER = r"""
DROP TRIGGER IF EXISTS journal_entries_tsvector_update ON public.journal_entries;
CREATE TRIGGER journal_entries_tsvector_update
BEFORE INSERT OR UPDATE ON public.journal_entries
FOR EACH ROW EXECUTE FUNCTION public.journal_entries_tsvector_update();
"""

INDEX_SQL = f"""
CREATE INDEX IF NOT EXISTS journal_entries_content_tsv_idx
ON public.journal_entries USING GIN ({TSVECTOR_COLUMN});
"""

DROP_SQL = f"""
DROP TRIGGER IF EXISTS journal_entries_tsvector_update ON public.journal_entries;
DROP FUNCTION IF EXISTS public.journal_entries_tsvector_update();
DROP INDEX IF EXISTS journal_entries_content_tsv_idx;
ALTER TABLE public.journal_entries DROP COLUMN IF EXISTS {TSVECTOR_COLUMN};
"""


def upgrade():
    if op.get_bind().dialect.name == "postgresql":
        # Add tsvector column
        op.execute(
            f"ALTER TABLE public.journal_entries ADD COLUMN IF NOT EXISTS {TSVECTOR_COLUMN} tsvector;"
        )
        # Backfill only the derived search projection. Do not change users'
        # sync versions, timestamps or sync status while indexing old entries.
        # Transactional DDL keeps the trigger disabled only inside this migration.
        op.execute(
            "ALTER TABLE public.journal_entries DISABLE TRIGGER bump_sync_version_journal_entries"
        )
        # Populate existing rows
        op.execute(f"""
            UPDATE public.journal_entries
            SET {TSVECTOR_COLUMN} = (
                to_tsvector('english', COALESCE(content, ''))
            );
        """)
        op.execute(
            "ALTER TABLE public.journal_entries ENABLE TRIGGER bump_sync_version_journal_entries"
        )
        # Create GIN index
        op.execute(INDEX_SQL)
        # Create trigger function and trigger
        op.execute(TRIGGER_FUNCTION)
        op.execute(CREATE_TRIGGER)
        op.execute("NOTIFY pgrst, 'reload schema';")


def downgrade():
    if op.get_bind().dialect.name == "postgresql":
        op.execute(DROP_SQL)
