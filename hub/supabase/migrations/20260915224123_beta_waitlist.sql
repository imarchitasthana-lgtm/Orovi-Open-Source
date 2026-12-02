-- Orovi public beta waitlist.
--
-- Written exclusively by the hub's server-side waitlist endpoint using the
-- Supabase service-role key (PostgREST). Row Level Security is enabled with
-- zero policies: anon/authenticated roles can neither read nor write.
-- citext gives case-insensitive email uniqueness (Foo@x.com == foo@x.com).
create extension if not exists citext;

create table if not exists public.beta_waitlist (
    id uuid primary key default gen_random_uuid(),
    email citext not null,
    created_at timestamptz not null default now(),
    status text not null default 'pending'
        constraint beta_waitlist_status_check
        check (status in ('pending', 'invited', 'active', 'unsubscribed')),
    -- Future-safe referral fields: unique per-row code + who referred them.
    referral_code text not null default encode(gen_random_bytes(8), 'hex')
        constraint beta_waitlist_referral_code_unique unique,
    referred_by text,
    constraint beta_waitlist_email_format_check
        check (
            length(trim(email::text)) <= 254
            and position('@' in trim(email::text)) > 1
            and position('.' in split_part(trim(email::text), '@', 2)) >= 1
        )
);

create unique index if not exists beta_waitlist_email_key
    on public.beta_waitlist (email);

alter table public.beta_waitlist enable row level security;

comment on table public.beta_waitlist is
    'Orovi public beta waitlist. Server-side writes only (hub service key); RLS enabled with no policies.';

-- Explicit grants: this Supabase project does NOT auto-expose new
-- tables to the Data API roles. Grant the hub's service_role exactly
-- what it needs; revoke everything from the browser-reachable roles.
-- RLS (enabled, zero policies) already denies every row operation for
-- them; the revoke means even a future RLS-disable can't expose rows.
grant select, insert, update on public.beta_waitlist to service_role;
revoke all on public.beta_waitlist from anon, authenticated;

-- Local SQLite (dev/test primary store) has no citext; the hub's SQLAlchemy
-- model mirrors these columns so both stores accept the same record shape.
