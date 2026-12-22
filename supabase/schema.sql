-- ============================================================================
-- DokanAI database schema, Row Level Security, and storage buckets
-- Run this once in the Supabase SQL Editor for a new project.
-- Safe to run again: tables, indexes, policies and functions are recreated.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Tables
-- ----------------------------------------------------------------------------

create table if not exists public.stores (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 60),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 40),
  whatsapp_number text not null check (whatsapp_number ~ '^\+?8801[3-9][0-9]{8}$'),
  logo_url text,
  ai_generation_limit integer not null default 50 check (ai_generation_limit >= 0),
  ai_generations_used_this_month integer not null default 0 check (ai_generations_used_this_month >= 0),
  ai_usage_reset_at timestamptz not null
    default ((date_trunc('month', now() at time zone 'Asia/Dhaka') + interval '1 month') at time zone 'Asia/Dhaka'),
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  title_en text not null check (char_length(btrim(title_en)) between 3 and 120),
  title_bn text not null check (char_length(btrim(title_bn)) between 2 and 120),
  description_en text not null check (char_length(btrim(description_en)) between 20 and 3000),
  description_bn text not null check (char_length(btrim(description_bn)) between 10 and 3000),
  price integer not null check (price > 0 and price <= 10000000),
  category text not null default 'other'
    check (category in ('fashion', 'home-living', 'beauty-care', 'food', 'handicraft', 'electronics', 'kids-toys', 'agriculture', 'other')),
  tags text[] not null default '{}'::text[] check (cardinality(tags) between 0 and 10),
  images text[] not null default '{}'::text[] check (cardinality(images) between 0 and 3),
  status text not null default 'active' check (status in ('active', 'draft')),
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  customer_name text not null check (char_length(btrim(customer_name)) between 2 and 80),
  customer_phone text not null check (customer_phone ~ '^\+8801[3-9][0-9]{8}$'),
  quantity integer not null check (quantity between 1 and 20),
  address text not null check (char_length(btrim(address)) between 10 and 300),
  notes text check (notes is null or char_length(notes) <= 500),
  status text not null default 'new' check (status in ('new', 'confirmed', 'delivered')),
  created_at timestamptz not null default now()
);

create index if not exists stores_owner_id_idx on public.stores (owner_id);
create index if not exists products_store_id_idx on public.products (store_id);
create index if not exists products_store_status_idx on public.products (store_id, status);
create index if not exists orders_store_id_idx on public.orders (store_id);
create index if not exists orders_store_created_idx on public.orders (store_id, created_at desc);
create index if not exists orders_product_id_idx on public.orders (product_id);

-- ----------------------------------------------------------------------------
-- Ownership helper (security definer avoids recursive RLS on stores)
-- ----------------------------------------------------------------------------

create or replace function public.owns_store(store_uuid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.stores s
    where s.id = store_uuid
      and s.owner_id = auth.uid()
  );
$$;

revoke all on function public.owns_store(uuid) from public;
grant execute on function public.owns_store(uuid) to anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- Monthly AI listing usage cap
-- Sellers can read their own usage (stores are readable) but cannot set the
-- limit or the counter directly. Security-definer RPCs run as postgres.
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

-- ----------------------------------------------------------------------------
-- Table privileges (RLS still decides which rows each role can touch)
-- ----------------------------------------------------------------------------

grant usage on schema public to anon, authenticated, service_role;

grant select on public.stores to anon, authenticated;
grant insert, update, delete on public.stores to authenticated;

grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;

grant insert on public.orders to anon, authenticated;
grant select, update, delete on public.orders to authenticated;

grant all privileges on public.stores, public.products, public.orders to service_role;

-- ----------------------------------------------------------------------------
-- Row Level Security
-- ----------------------------------------------------------------------------

alter table public.stores enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;

-- Stores: the shop profile is public catalog data. Only the owner can change it.
drop policy if exists "Stores are readable by everyone" on public.stores;
create policy "Stores are readable by everyone"
  on public.stores for select
  to anon, authenticated
  using (true);

drop policy if exists "Sellers can create their own store" on public.stores;
create policy "Sellers can create their own store"
  on public.stores for insert
  to authenticated
  with check (owner_id = auth.uid());

drop policy if exists "Sellers can update their own store" on public.stores;
create policy "Sellers can update their own store"
  on public.stores for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "Sellers can delete their own store" on public.stores;
create policy "Sellers can delete their own store"
  on public.stores for delete
  to authenticated
  using (owner_id = auth.uid());

-- Products: anyone can read active products. Sellers can read all of their own
-- products (including drafts) and create, edit or delete only their own.
drop policy if exists "Products are public when active or owned by the seller" on public.products;
create policy "Products are public when active or owned by the seller"
  on public.products for select
  to anon, authenticated
  using (status = 'active' or public.owns_store(store_id));

drop policy if exists "Sellers can create products in their own store" on public.products;
create policy "Sellers can create products in their own store"
  on public.products for insert
  to authenticated
  with check (public.owns_store(store_id));

drop policy if exists "Sellers can update products in their own store" on public.products;
create policy "Sellers can update products in their own store"
  on public.products for update
  to authenticated
  using (public.owns_store(store_id))
  with check (public.owns_store(store_id));

drop policy if exists "Sellers can delete products in their own store" on public.products;
create policy "Sellers can delete products in their own store"
  on public.products for delete
  to authenticated
  using (public.owns_store(store_id));

-- Orders: buyers can create a "new" order for an active product. They cannot
-- read orders back. Only the seller who owns the store can read or update them.
drop policy if exists "Anyone can place an order for an active product" on public.orders;
create policy "Anyone can place an order for an active product"
  on public.orders for insert
  to anon, authenticated
  with check (
    status = 'new'
    and exists (
      select 1
      from public.products p
      where p.id = product_id
        and p.store_id = orders.store_id
        and p.status = 'active'
    )
  );

drop policy if exists "Sellers can read orders for their own store" on public.orders;
create policy "Sellers can read orders for their own store"
  on public.orders for select
  to authenticated
  using (public.owns_store(store_id));

drop policy if exists "Sellers can update orders for their own store" on public.orders;
create policy "Sellers can update orders for their own store"
  on public.orders for update
  to authenticated
  using (public.owns_store(store_id))
  with check (public.owns_store(store_id));

drop policy if exists "Sellers can delete orders for their own store" on public.orders;
create policy "Sellers can delete orders for their own store"
  on public.orders for delete
  to authenticated
  using (public.owns_store(store_id));

-- ----------------------------------------------------------------------------
-- Storage buckets and policies
-- Files live at <auth user id>/<random name>, so sellers can only change
-- files inside their own folder. Both buckets are public for catalog images.
-- ----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('product-images', 'product-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('store-logos', 'store-logos', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "DokanAI images are publicly readable" on storage.objects;
create policy "DokanAI images are publicly readable"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id in ('product-images', 'store-logos'));

drop policy if exists "Sellers can upload their own DokanAI images" on storage.objects;
create policy "Sellers can upload their own DokanAI images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id in ('product-images', 'store-logos')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Sellers can update their own DokanAI images" on storage.objects;
create policy "Sellers can update their own DokanAI images"
  on storage.objects for update
  to authenticated
  using (
    bucket_id in ('product-images', 'store-logos')
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id in ('product-images', 'store-logos')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Sellers can delete their own DokanAI images" on storage.objects;
create policy "Sellers can delete their own DokanAI images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id in ('product-images', 'store-logos')
    and (storage.foldername(name))[1] = auth.uid()::text
  );
