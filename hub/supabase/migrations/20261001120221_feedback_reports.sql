create table public.feedback_reports (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  message text not null check (char_length(btrim(message)) between 1 and 4000),
  suggestion text check (suggestion is null or char_length(suggestion) <= 2000),
  created_at timestamptz not null default now()
);
create index feedback_reports_user_created_idx on public.feedback_reports (user_id, created_at desc);
alter table public.feedback_reports enable row level security;
revoke all on public.feedback_reports from public, anon, authenticated;
grant insert (id, user_id, message, suggestion) on public.feedback_reports to authenticated;
grant select (id) on public.feedback_reports to authenticated;
grant all on public.feedback_reports to service_role;
create policy "Registered users submit their own feedback"
  on public.feedback_reports for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and coalesce((select auth.jwt()->>'is_anonymous')::boolean, false) = false
  );
create policy "Users can confirm their own report IDs"
  on public.feedback_reports for select to authenticated
  using (
    (select auth.uid()) = user_id
    and coalesce((select auth.jwt()->>'is_anonymous')::boolean, false) = false
  );
comment on table public.feedback_reports is 'Private product feedback. Review through the project owner dashboard; client accounts can only insert their own reports and confirm their own IDs.';
notify pgrst, 'reload schema';
