-- Orovi — ownership RLS policies for application tables.
--
-- WHY THIS EXISTS
-- ---------------
-- ``20260927000000_app_tables_rls.sql`` closed the hole where ``anon`` and
-- ``authenticated`` each held 266 table grants on 38 tables with RLS disabled.
-- It removed the grants but deliberately left no policies, because ownership
-- had not been modelled yet. This migration supplies that model: browser roles
-- can now reach exactly the rows they own, and nothing else.
--
-- OWNERSHIP MODEL
-- ---------------
-- ``profiles.id`` IS the Supabase ``auth.users.id`` (the hub builds it from the
-- JWT ``sub`` claim in ``AuthService``), so ``auth.uid()`` identifies a profile
-- directly. Ownership is therefore:
--
--   * ``profile_id``   = auth.uid()
--   * ``profiles.id``  = auth.uid()
--   * ``tasks``        — owner_id, created_by_id OR assigned_to_id = auth.uid()
--   * child tables     — the parent row is owned (subtasks.task_id, ...)
--
-- Household membership is deliberately NOT treated as a sharing boundary.
-- Every user-visible surface in Orovi is single-profile, so a household-wide
-- policy would grant one member read/write access to another member's journal,
-- AI conversations and health entries for no product benefit.
--
-- HOW THE HUB REACHES THIS
-- ------------------------
-- The hub reads and writes through PostgREST with the *service-role* key, and
-- ``service_role`` has BYPASSRLS. These policies therefore cannot affect hub
-- traffic — verified, not assumed, after applying.
--
-- DEFENCE IN DEPTH
-- ----------------
-- ``anon`` keeps zero privileges on every application table. RLS is enabled
-- everywhere; a table with RLS enabled and no policy denies all rows, so an
-- omission here fails closed rather than open.

begin;

-- ---------------------------------------------------------------------------
-- 1. Ownership helpers.
--
-- SECURITY DEFINER so that evaluating a child policy reads the parent table
-- with the definer's privileges. Without this, a policy on ``subtasks`` that
-- consults ``tasks`` would re-enter the policy on ``tasks`` (infinite
-- recursion). ``set search_path`` pins resolution so a caller cannot shadow
-- the table being read.
-- ---------------------------------------------------------------------------

create or replace function public.owns_task(p_id uuid)
returns boolean language sql stable security definer
set search_path = public, pg_temp as $$
    select exists (
        select 1 from public.tasks t
        where t.id = p_id
          and auth.uid() in (t.owner_id, t.created_by_id, t.assigned_to_id)
    );
$$;

create or replace function public.owns_goal(p_id uuid)
returns boolean language sql stable security definer
set search_path = public, pg_temp as $$
    select exists (select 1 from public.goals g where g.id = p_id and g.profile_id = auth.uid());
$$;

create or replace function public.owns_daily_plan(p_id uuid)
returns boolean language sql stable security definer
set search_path = public, pg_temp as $$
    select exists (
        select 1 from public.daily_plans d where d.id = p_id and d.profile_id = auth.uid()
    );
$$;

create or replace function public.owns_focus_session(p_id uuid)
returns boolean language sql stable security definer
set search_path = public, pg_temp as $$
    select exists (
        select 1 from public.focus_sessions f where f.id = p_id and f.profile_id = auth.uid()
    );
$$;

create or replace function public.owns_screen_time_policy(p_id uuid)
returns boolean language sql stable security definer
set search_path = public, pg_temp as $$
    select exists (
        select 1 from public.screen_time_policies s
        where s.id = p_id and s.profile_id = auth.uid()
    );
$$;

create or replace function public.owns_ai_conversation(p_id uuid)
returns boolean language sql stable security definer
set search_path = public, pg_temp as $$
    select exists (
        select 1 from public.ai_conversations c where c.id = p_id and c.profile_id = auth.uid()
    );
$$;

create or replace function public.owns_agent_task(p_id uuid)
returns boolean language sql stable security definer
set search_path = public, pg_temp as $$
    select exists (
        select 1 from public.agent_tasks a where a.id = p_id and a.profile_id = auth.uid()
    );
$$;

-- ``households`` has no owner column: ownership is membership, and the
-- membership row is itself profile-scoped.
create or replace function public.owns_household(p_id uuid)
returns boolean language sql stable security definer
set search_path = public, pg_temp as $$
    select exists (
        select 1 from public.household_members hm
        where hm.household_id = p_id and hm.profile_id = auth.uid()
    );
$$;

-- ``create function`` grants EXECUTE to PUBLIC by default. These helpers only
-- ever reveal information about the caller's own rows, but there is no reason
-- for an anonymous session to be able to call them, so take that back.
revoke all on function public.owns_task(uuid) from public, anon;
revoke all on function public.owns_goal(uuid) from public, anon;
revoke all on function public.owns_daily_plan(uuid) from public, anon;
revoke all on function public.owns_focus_session(uuid) from public, anon;
revoke all on function public.owns_screen_time_policy(uuid) from public, anon;
revoke all on function public.owns_ai_conversation(uuid) from public, anon;
revoke all on function public.owns_agent_task(uuid) from public, anon;
revoke all on function public.owns_household(uuid) from public, anon;

grant execute on function public.owns_task(uuid) to authenticated;
grant execute on function public.owns_goal(uuid) to authenticated;
grant execute on function public.owns_daily_plan(uuid) to authenticated;
grant execute on function public.owns_focus_session(uuid) to authenticated;
grant execute on function public.owns_screen_time_policy(uuid) to authenticated;
grant execute on function public.owns_ai_conversation(uuid) to authenticated;
grant execute on function public.owns_agent_task(uuid) to authenticated;
grant execute on function public.owns_household(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Direct-ownership tables: the row's owner column equals auth.uid().
--
-- Predicates are written out rather than derived from the column name because
-- two columns are not ``uuid``: ``referral_codes.profile_id`` is ``text``
-- (``text = uuid`` has no operator), so it needs an explicit cast.
-- ---------------------------------------------------------------------------

do $$
declare
    t record;
begin
    for t in
        select * from (values
            ('profiles',                 'id = auth.uid()'),
            ('household_members',        'profile_id = auth.uid()'),
            ('devices',                  'profile_id = auth.uid()'),
            ('daily_plans',              'profile_id = auth.uid()'),
            ('calendar_events',          'created_by_id = auth.uid()'),
            ('books',                    'profile_id = auth.uid()'),
            ('reading_sessions',         'profile_id = auth.uid()'),
            ('book_notes',               'profile_id = auth.uid()'),
            ('reading_streaks',          'profile_id = auth.uid()'),
            ('focus_sessions',           'profile_id = auth.uid()'),
            ('focus_blocklists',         'profile_id = auth.uid()'),
            ('screen_time_policies',     'profile_id = auth.uid()'),
            ('unlock_requests',          'profile_id = auth.uid()'),
            ('emergency_overrides',      'profile_id = auth.uid()'),
            ('activity_snapshots',       'profile_id = auth.uid()'),
            ('productivity_reports',     'profile_id = auth.uid()'),
            ('ai_conversations',         'profile_id = auth.uid()'),
            ('ai_memory',                'profile_id = auth.uid()'),
            ('ai_settings',              'profile_id = auth.uid()'),
            ('aisummary',                'profile_id = auth.uid()'),
            ('agent_tasks',              'profile_id = auth.uid()'),
            ('goals',                    'profile_id = auth.uid()'),
            ('health_entries',           'profile_id = auth.uid()'),
            ('journal_entries',          'profile_id = auth.uid()'),
            ('notifications',            'profile_id = auth.uid()'),
            ('notification_preferences', 'profile_id = auth.uid()'),
            ('user_settings',            'profile_id = auth.uid()'),
            ('referral_codes',           'profile_id = auth.uid()::text'),
            ('households',               'public.owns_household(id)')
        ) as x(table_name, predicate)
    loop
        execute format('alter table public.%I enable row level security', t.table_name);
        execute format('revoke all on table public.%I from anon', t.table_name);
        execute format(
            'grant select, insert, update, delete on table public.%I to authenticated',
            t.table_name
        );

        execute format('drop policy if exists own_rows on public.%I', t.table_name);
        execute format('drop policy if exists own_insert on public.%I', t.table_name);
        execute format('drop policy if exists own_update on public.%I', t.table_name);
        execute format('drop policy if exists own_delete on public.%I', t.table_name);
        -- SELECT / UPDATE / DELETE are filtered by the existing row.
        execute format(
            'create policy own_rows on public.%I for select to authenticated using (%s)',
            t.table_name, t.predicate
        );
        -- INSERT is checked against the row being written, so a user cannot
        -- create a row owned by somebody else.
        execute format(
            'create policy own_insert on public.%I for insert to authenticated with check (%s)',
            t.table_name, t.predicate
        );
        execute format(
            'create policy own_update on public.%I for update to authenticated '
            'using (%s) with check (%s)',
            t.table_name, t.predicate, t.predicate
        );
        execute format(
            'create policy own_delete on public.%I for delete to authenticated using (%s)',
            t.table_name, t.predicate
        );
    end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 3. tasks — ownership by any of three columns.
-- ---------------------------------------------------------------------------

do $$
begin
    execute 'alter table public.tasks enable row level security';
    execute 'revoke all on table public.tasks from anon';
    execute 'grant select, insert, update, delete on table public.tasks to authenticated';

    execute 'drop policy if exists own_rows on public.tasks';
    execute 'drop policy if exists own_insert on public.tasks';
    execute 'drop policy if exists own_update on public.tasks';
    execute 'drop policy if exists own_delete on public.tasks';
    execute 'create policy own_rows on public.tasks for select to authenticated '
            'using (auth.uid() in (owner_id, created_by_id, assigned_to_id))';
    execute 'drop policy if exists own_insert on public.tasks';
    execute 'create policy own_insert on public.tasks for insert to authenticated '
            'with check (auth.uid() in (owner_id, created_by_id, assigned_to_id))';
    execute 'drop policy if exists own_update on public.tasks';
    execute 'create policy own_update on public.tasks for update to authenticated '
            'using (auth.uid() in (owner_id, created_by_id, assigned_to_id)) '
            'with check (auth.uid() in (owner_id, created_by_id, assigned_to_id))';
    execute 'drop policy if exists own_delete on public.tasks';
    execute 'create policy own_delete on public.tasks for delete to authenticated '
            'using (auth.uid() in (owner_id, created_by_id, assigned_to_id))';
end $$;

-- ---------------------------------------------------------------------------
-- 4. Child tables — ownership inherited from the parent row.
-- ---------------------------------------------------------------------------

do $$
declare
    t record;
begin
    for t in
        select * from (values
            ('subtasks',                'public.owns_task(task_id)'),
            ('task_attachments',        'public.owns_task(task_id)'),
            ('task_dependencies',       'public.owns_task(task_id) and public.owns_task(depends_on_task_id)'),
            ('goal_milestones',         'public.owns_goal(goal_id)'),
            ('schedule_blocks',         'public.owns_daily_plan(daily_plan_id)'),
            ('focus_interruptions',     'public.owns_focus_session(focus_session_id)'),
            ('screen_time_unlock_rules','public.owns_screen_time_policy(policy_id)'),
            ('ai_messages',             'public.owns_ai_conversation(conversation_id)'),
            ('agent_steps',             'public.owns_agent_task(agent_task_id)')
        ) as x(table_name, predicate)
    loop
        execute format('alter table public.%I enable row level security', t.table_name);
        execute format('revoke all on table public.%I from anon', t.table_name);
        execute format(
            'grant select, insert, update, delete on table public.%I to authenticated',
            t.table_name
        );

        execute format('drop policy if exists own_rows on public.%I', t.table_name);
        execute format('drop policy if exists own_insert on public.%I', t.table_name);
        execute format('drop policy if exists own_update on public.%I', t.table_name);
        execute format('drop policy if exists own_delete on public.%I', t.table_name);
        execute format(
            'create policy own_rows on public.%I for select to authenticated using (%s)',
            t.table_name, t.predicate
        );
        execute format(
            'create policy own_insert on public.%I for insert to authenticated with check (%s)',
            t.table_name, t.predicate
        );
        execute format(
            'create policy own_update on public.%I for update to authenticated '
            'using (%s) with check (%s)',
            t.table_name, t.predicate, t.predicate
        );
        execute format(
            'create policy own_delete on public.%I for delete to authenticated using (%s)',
            t.table_name, t.predicate
        );
    end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 5. Hub-internal tables — the browser has no business here, so RLS is on with
--    no policies at all and every browser grant removed. These are reachable
--    only by the hub's service-role key.
-- ---------------------------------------------------------------------------

do $$
declare
    t text;
begin
    foreach t in array array['sync_outbox', 'sync_cursors', 'support_tickets', 'beta_waitlist']
    loop
        execute format('alter table public.%I enable row level security', t);
        execute format('revoke all on table public.%I from anon, authenticated', t);
    end loop;
end $$;

-- Alembic's own bookkeeping table. It holds no user data, but an anonymous
-- session should not be able to rewrite the recorded revision and mislead a
-- deployment.
alter table public.alembic_version enable row level security;
revoke all on table public.alembic_version from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 6. Stop the leak from re-growing.
--
-- Supabase installs ``alter default privileges ... grant all on tables to anon,
-- authenticated`` for the ``public`` schema, so *every newly created table* is
-- born world-readable. That is why the earlier lockdown was already incomplete
-- by the time it was written: ``agent_tasks``, ``health_entries`` and
-- ``goal_milestones`` all arrived with fresh ``anon`` grants.
--
-- Revoking the defaults means a table added by a future migration is private
-- until a migration explicitly grants and polices it, so a forgotten policy
-- results in a denial rather than an exposure. ``service_role`` keeps its
-- defaults — the hub depends on them.
-- ---------------------------------------------------------------------------

alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on tables from authenticated;
alter default privileges in schema public revoke all on functions from anon;

alter default privileges in schema public revoke all on sequences from anon;
alter default privileges in schema public revoke all on sequences from authenticated;

commit;
