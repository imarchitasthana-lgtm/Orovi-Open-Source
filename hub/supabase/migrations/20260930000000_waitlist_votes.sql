-- Existing email-only signups remain valid. Both deployment paths can run safely.
alter table public.beta_waitlist
    add column if not exists name varchar(80),
    add column if not exists preferred_theme varchar(32);
do $$ begin
    if not exists (select 1 from pg_constraint where conname = 'ck_waitlist_theme' and conrelid = 'public.beta_waitlist'::regclass) then
        alter table public.beta_waitlist add constraint ck_waitlist_theme check (preferred_theme is null or preferred_theme in ('charcoal_sage', 'ivory_forest', 'midnight_lavender'));
    end if;
end $$;
alter table public.beta_waitlist enable row level security;
revoke all on public.beta_waitlist from anon, authenticated;
grant select, insert, update on public.beta_waitlist to service_role;
