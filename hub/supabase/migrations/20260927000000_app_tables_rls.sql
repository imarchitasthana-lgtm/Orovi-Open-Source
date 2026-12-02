-- Orovi — lock down the application tables (Supabase).
--
-- WHY THIS EXISTS
-- Supabase grants the `anon` and `authenticated` roles full table privileges
-- on every newly created `public` table by default. With Row Level Security
-- DISABLED, those grants are the whole authorization story — and `anon` is
-- reachable with the publishable/anon key, which is inlined into the browser
-- bundle by design (NEXT_PUBLIC_SUPABASE_ANON_KEY).
--
-- The result was that anyone holding that public key could read, insert,
-- update and DELETE every row of every user's data — tasks, journal entries,
-- profiles, health entries, AI conversations. Confirmed by probe before this
-- migration was written: an unauthenticated PostgREST DELETE returned 204, and
-- a row inserted with the service-role key was readable with the anon key.
--
-- WHY IT IS SAFE FOR THE HUB
-- The hub authenticates every PostgREST call with the service-role key
-- (see ``SupabaseTableStore``), and ``service_role`` BYPASSES RLS. Application
-- traffic is therefore completely unaffected by enabling RLS or by revoking
-- the browser-reachable roles. This mirrors — and now generalises — the pattern
-- already established for ``public.beta_waitlist`` in
-- ``20260915224123_beta_waitlist.sql``.
--
-- SCOPE
-- Every table in ``public`` except ``alembic_version`` (migration bookkeeping,
-- never exposed). Future tables are NOT covered automatically: this migration
-- is the correct home for new tables, and a follow-up issue should replace this
-- loop with Supabase's default-privilege tightening so new tables are denied by
-- construction.
--
-- IDEMPOTENT: safe to re-run, and safe to run on a database where some tables
-- already have RLS enabled.

do $$
declare
    t record;
begin
    for t in
        select c.relname as name
        from pg_class c
        join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public'
          and c.relkind = 'r'          -- ordinary tables only
          and c.relname <> 'alembic_version'
    loop
        -- 1. Turn RLS on. With zero policies this denies every row operation
        --    for any role that does not bypass RLS.
        execute format('alter table public.%I enable row level security', t.name);

        -- 2. Revoke the default grants from the browser-reachable roles, so
        --    even a future accidental RLS disable cannot expose rows.
        execute format('revoke all on public.%I from anon, authenticated', t.name);
    end loop;
end
$$;

-- Sequences back identity/serial columns. The hub uses client-generated UUIDs,
-- so these are not needed by any browser role; revoke them for consistency.
revoke all on all sequences in schema public from anon, authenticated;

comment on schema public is
    'Orovi application schema. All tables RLS-enabled with no browser policies; '
    'reads and writes are hub-mediated via the service-role key (PostgREST) or '
    'the FastAPI hub. anon/authenticated hold no privileges. '
    'See 20260927000000_app_tables_rls.sql.';
