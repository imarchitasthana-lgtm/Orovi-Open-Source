-- Orovi public beta waitlist — PostgREST RPC functions.
--
-- These are called directly by the web app's `/api/waitlist/*` endpoints
-- using the anon key. The functions run with SECURITY DEFINER (service_role
-- privileges) so the browser never touches the table directly — RLS stays
-- enabled with zero policies on `public.beta_waitlist`.

create extension if not exists citext;

-- waitlist_join(email, referral_code?) -> jsonb
-- Normalizes email, inserts (or finds existing), credits referrer,
-- returns the row's referral_code, position, and premium pass fields.
create or replace function public.waitlist_join(
    p_email citext,
    p_ref_code text default null
) returns jsonb language plpgsql security definer as $$
declare
    v_row public.beta_waitlist%rowtype;
    v_position bigint;
    v_referred boolean := false;
    v_premium_code text;
    v_premium_months int := 1;
begin
    -- Normalize
    p_email := lower(trim(p_email));
    p_ref_code := nullif(lower(trim(p_ref_code)), '');

    -- Try to insert (idempotent on email)
    insert into public.beta_waitlist (email, referred_by)
    values (p_email, p_ref_code)
    on conflict (email) do nothing
    returning * into v_row;

    -- If conflict, fetch existing row
    if v_row is null then
        select * into v_row from public.beta_waitlist where email = p_email;
    end if;

    -- If we had a valid referrer and this is a fresh signup, credit them
    if p_ref_code is not null and v_row.referred_by = p_ref_code then
        v_referred := true;
    end if;

    -- Position = count of signups before this one (by created_at)
    select count(*) into v_position
    from public.beta_waitlist
    where created_at < v_row.created_at
       or (created_at = v_row.created_at and id <= v_row.id);

    -- Premium pass code (deterministic from row id)
    v_premium_code := 'EARLY-' || encode(substring(v_row.id::text from 1 for 8), 'hex');

    return jsonb_build_object(
        'code', v_row.referral_code,
        'position', v_position + 1,
        'referrals', 0, -- TODO: count downstream referrals if needed
        'referred', v_referred,
        'premiumCode', v_premium_code,
        'premiumMonths', v_premium_months
    );
end;
$$;

-- waitlist_count() -> jsonb
-- Returns total signup count for the live counter.
create or replace function public.waitlist_count()
returns jsonb language plpgsql security definer as $$
declare
    v_count bigint;
begin
    select count(*) into v_count from public.beta_waitlist;
    return jsonb_build_object('waitlist_count', v_count);
end;
$$;

-- Grant execute to anon so the web endpoints can call them
grant execute on function public.waitlist_join(citext, text) to anon;
grant execute on function public.waitlist_count() to anon;