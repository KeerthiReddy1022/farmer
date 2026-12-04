-- ============================================================================
-- KrishiKhata - Farmer Crop Expenditure & Profit Management System
-- Complete PostgreSQL / Supabase Schema
-- Run this entire script in your Supabase Dashboard -> SQL Editor
-- ============================================================================

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. FARMERS TABLE
-- ============================================================================
create table if not exists public.farmers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) >= 2),
  phone text unique not null check (phone ~ '^[6-9][0-9]{9}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_farmers_phone on public.farmers (phone);

-- ============================================================================
-- 2. CROPS TABLE
-- ============================================================================
create table if not exists public.crops (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.farmers(id) on delete cascade,
  crop_name text not null check (char_length(trim(crop_name)) >= 1),
  crop_variety text,
  land_area numeric(10, 2) not null default 1 check (land_area >= 0),
  land_unit text not null default 'Acres',
  season text not null default 'Kharif' check (season in ('Kharif', 'Rabi', 'Zaid', 'Other')),
  start_date date not null default current_date,
  expected_harvest_date date,
  actual_harvest_date date,
  status text not null default 'Active' check (status in ('Active', 'Completed')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_crops_farmer_id on public.crops (farmer_id);
create index if not exists idx_crops_status on public.crops (farmer_id, status);

-- ============================================================================
-- 3. EXPENSES TABLE
-- ============================================================================
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  crop_id uuid not null references public.crops(id) on delete cascade,
  farmer_id uuid not null references public.farmers(id) on delete cascade,
  category text not null,
  description text not null check (char_length(trim(description)) >= 1),
  amount numeric(12, 2) not null check (amount >= 0),
  quantity numeric(12, 2) check (quantity is null or quantity >= 0),
  unit text,
  unit_price numeric(12, 2) check (unit_price is null or unit_price >= 0),
  vendor_name text,
  expense_date date not null default current_date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_expenses_crop_id on public.expenses (crop_id);
create index if not exists idx_expenses_farmer_id on public.expenses (farmer_id);
create index if not exists idx_expenses_date on public.expenses (crop_id, expense_date desc);

-- ============================================================================
-- 4. HARVESTS TABLE (Supports multiple harvest records per crop)
-- ============================================================================
create table if not exists public.harvests (
  id uuid primary key default gen_random_uuid(),
  crop_id uuid not null references public.crops(id) on delete cascade,
  farmer_id uuid not null references public.farmers(id) on delete cascade,
  harvest_date date not null default current_date,
  quantity numeric(12, 2) not null check (quantity > 0),
  quantity_unit text not null default 'Quintal',
  selling_price_per_unit numeric(12, 2) not null check (selling_price_per_unit >= 0),
  total_amount numeric(12, 2) not null check (total_amount >= 0),
  buyer_name text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_harvests_crop_id on public.harvests (crop_id);
create index if not exists idx_harvests_farmer_id on public.harvests (farmer_id);

-- ============================================================================
-- 5. AUTOMATIC updated_at TRIGGER
-- ============================================================================
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_farmers_updated_at on public.farmers;
create trigger set_farmers_updated_at
  before update on public.farmers
  for each row execute function public.handle_updated_at();

drop trigger if exists set_crops_updated_at on public.crops;
create trigger set_crops_updated_at
  before update on public.crops
  for each row execute function public.handle_updated_at();

drop trigger if exists set_expenses_updated_at on public.expenses;
create trigger set_expenses_updated_at
  before update on public.expenses
  for each row execute function public.handle_updated_at();

drop trigger if exists set_harvests_updated_at on public.harvests;
create trigger set_harvests_updated_at
  before update on public.harvests
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 6. ROW LEVEL SECURITY (RLS)
-- ============================================================================
-- RLS is enabled on all tables to block unauthenticated direct browser queries
-- via the public anon key.
--
-- KrishiKhata's Next.js API routes verify the server-signed HTTP-only session
-- cookie and query Supabase using SUPABASE_SERVICE_ROLE_KEY (server-only),
-- strictly filtering every query by the authenticated farmer_id.
--
-- If you later migrate to Supabase Auth (OTP), replace these policies with
-- `auth.uid() = farmer_id` policies.
-- ============================================================================
alter table public.farmers enable row level security;
alter table public.crops enable row level security;
alter table public.expenses enable row level security;
alter table public.harvests enable row level security;

-- Deny direct anon access by default (service_role bypasses RLS on the server)
drop policy if exists "Deny anon access to farmers" on public.farmers;
create policy "Deny anon access to farmers"
  on public.farmers for all
  to anon, authenticated
  using (false)
  with check (false);

drop policy if exists "Deny anon access to crops" on public.crops;
create policy "Deny anon access to crops"
  on public.crops for all
  to anon, authenticated
  using (false)
  with check (false);

drop policy if exists "Deny anon access to expenses" on public.expenses;
create policy "Deny anon access to expenses"
  on public.expenses for all
  to anon, authenticated
  using (false)
  with check (false);

drop policy if exists "Deny anon access to harvests" on public.harvests;
create policy "Deny anon access to harvests"
  on public.harvests for all
  to anon, authenticated
  using (false)
  with check (false);
