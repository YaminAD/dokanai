-- ============================================================================
-- DokanAI migration: monthly AI listing generation cap (+ CSV export)
-- Run once in the Supabase SQL Editor as the postgres owner (the default).
-- Safe to run again.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Store AI usage columns
-- ----------------------------------------------------------------------------

alter table public.stores
  add column if not exists ai_generation_limit integer not null default 50,
  add column if not exists ai_generations_used_this_month integer not null default 0,
  add column if not exists ai_usage_reset_at timestamptz not null
    default ((date_trunc('month', now() at time zone 'Asia/Dhaka') + interval '1 month') at time zone 'Asia/Dhaka');

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'stores_ai_usage_nonnegative'
      and conrelid = 'public.stores'::regclass
  ) then
    alter table public.stores
      add constraint stores_ai_usage_nonnegative
      check (ai_generation_limit >= 0 and ai_generations_used_this_month >= 0);
  end if;
end;
$$;

-- ----------------------------------------------------------------------------
-- Protect the AI usage columns from direct seller writes.
-- Sellers use the publishable/anon key plus their session. PostgREST runs
-- those requests as "authenticated". The security-definer RPCs below run as
-- the function owner ("postgres"), and the service role runs as "service_role",
-- so both can still update these columns.
-- ----------------------------------------------------------------------------

create or replace function public.protect_store_ai_usage()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_next_reset timestamptz :=
    (date_trunc('month', now() at time zone 'Asia/Dhaka') + interval '1 month') at time zone 'Asia/Dhaka';
begin
  if current_user not in ('postgres', 'supabase_admin', 'service_role') then
    if tg_op = 'INSERT' then
      new.ai_generation_limit := 50;
      new.ai_generations_used_this_month := 0;
      new.ai_usage_reset_at := v_next_reset;
    elsif tg_op = 'UPDATE' then
      new.ai_generation_limit := old.ai_generation_limit;
      new.ai_generations_used_this_month := old.ai_generations_used_this_month;
      new.ai_usage_reset_at := old.ai_usage_reset_at;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_store_ai_usage on public.stores;
create trigger protect_store_ai_usage
  before insert or update on public.stores
  for each row execute function public.protect_store_ai_usage();

-- ----------------------------------------------------------------------------
-- Reset helper: clears the monthly counter when ai_usage_reset_at has passed.
-- The next reset date is the start of the next Dhaka calendar month.
-- ----------------------------------------------------------------------------

create or replace function public.reset_ai_usage_if_due()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_next_reset timestamptz :=
    (date_trunc('month', now() at time zone 'Asia/Dhaka') + interval '1 month') at time zone 'Asia/Dhaka';
begin
  if auth.uid() is null then
    return;
  end if;

  update public.stores
     set ai_generations_used_this_month = 0,
         ai_usage_reset_at = v_next_reset
   where owner_id = auth.uid()
     and (ai_usage_reset_at is null or ai_usage_reset_at <= now());
end;
$$;

-- ----------------------------------------------------------------------------
-- Read the logged-in seller's usage (also resets the counter when due).
-- ----------------------------------------------------------------------------

create or replace function public.get_ai_usage()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_store public.stores;
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'error', 'unauthorized');
  end if;

  perform public.reset_ai_usage_if_due();

  select *
    into v_store
    from public.stores
   where owner_id = auth.uid();

  if not found then
    return jsonb_build_object('ok', false, 'error', 'store_missing');
  end if;

  return jsonb_build_object(
    'ok', true,
    'limit', v_store.ai_generation_limit,
    'used', v_store.ai_generations_used_this_month,
    'remaining', greatest(v_store.ai_generation_limit - v_store.ai_generations_used_this_month, 0),
    'reset_at', v_store.ai_usage_reset_at
  );
end;
$$;

-- ----------------------------------------------------------------------------
-- Increment the logged-in seller's counter. Called only after a successful
-- generation (real provider or mock). Resets first if the month rolled over.
-- ----------------------------------------------------------------------------

create or replace function public.increment_ai_generation()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_store public.stores;
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'error', 'unauthorized');
  end if;

  perform public.reset_ai_usage_if_due();

  update public.stores
     set ai_generations_used_this_month = ai_generations_used_this_month + 1
   where owner_id = auth.uid()
     and ai_generations_used_this_month < ai_generation_limit
  returning * into v_store;

  if not found then
    select *
      into v_store
      from public.stores
     where owner_id = auth.uid();

    if not found then
      return jsonb_build_object('ok', false, 'error', 'store_missing');
    end if;

    return jsonb_build_object(
      'ok', true,
      'incremented', false,
      'limit', v_store.ai_generation_limit,
      'used', v_store.ai_generations_used_this_month,
      'remaining', greatest(v_store.ai_generation_limit - v_store.ai_generations_used_this_month, 0),
      'reset_at', v_store.ai_usage_reset_at
    );
  end if;

  return jsonb_build_object(
    'ok', true,
    'incremented', true,
    'limit', v_store.ai_generation_limit,
    'used', v_store.ai_generations_used_this_month,
    'remaining', greatest(v_store.ai_generation_limit - v_store.ai_generations_used_this_month, 0),
    'reset_at', v_store.ai_usage_reset_at
  );
end;
$$;

revoke all on function public.protect_store_ai_usage() from public;
revoke all on function public.reset_ai_usage_if_due() from public;
revoke all on function public.get_ai_usage() from public;
revoke all on function public.increment_ai_generation() from public;

grant execute on function public.reset_ai_usage_if_due() to authenticated, service_role;
grant execute on function public.get_ai_usage() to authenticated, service_role;
grant execute on function public.increment_ai_generation() to authenticated, service_role;
