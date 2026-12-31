-- ==========================================================================
-- CHIPSTORE — Initial PostgreSQL / Supabase Migration
-- Team Tekmaan | The Blue Signal
-- Stack: Supabase (PostgreSQL + Auth + Storage + RLS), Stripe, Shippo
-- ==========================================================================

create extension if not exists pgcrypto;

-- --------------------------------------------------------------------------
-- Utility trigger for updated_at
-- --------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- --------------------------------------------------------------------------
-- Roles & Profiles
-- --------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum ('customer', 'staff', 'admin', 'technician');
exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  phone text,
  role public.user_role not null default 'customer',
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Role helpers for RLS
create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'staff', 'technician')
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- --------------------------------------------------------------------------
-- Addresses
-- --------------------------------------------------------------------------
create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text,
  full_name text not null,
  line1 text not null,
  line2 text,
  city text not null,
  province text not null,
  postal_code text not null,
  country text not null default 'CA' check (country = 'CA'),
  phone text,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_addresses_user on public.addresses(user_id);

-- --------------------------------------------------------------------------
-- Catalogue
-- --------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  image_url text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  brand text,
  category_id uuid references public.categories(id) on delete set null,
  short_description text,
  description text,
  specs jsonb not null default '[]'::jsonb,
  status text not null default 'draft' check (status in ('draft', 'active', 'archived')),
  is_featured boolean not null default false,
  is_demo boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_status on public.products(status) where deleted_at is null;

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  sku text not null unique,
  name text not null,
  options jsonb not null default '{}'::jsonb,
  price_cents int not null check (price_cents >= 0),
  compare_at_cents int check (compare_at_cents is null or compare_at_cents >= 0),
  weight_grams int check (weight_grams is null or weight_grams >= 0),
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_variants_product on public.product_variants(product_id);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  alt text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists idx_images_product on public.product_images(product_id);

create table if not exists public.inventory (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null unique references public.product_variants(id) on delete cascade,
  quantity int not null default 0 check (quantity >= 0),
  low_stock_threshold int not null default 3 check (low_stock_threshold >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- --------------------------------------------------------------------------
-- Carts
-- --------------------------------------------------------------------------
create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  quantity int not null check (quantity > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (cart_id, variant_id)
);

-- --------------------------------------------------------------------------
-- Shipping & Tax Config
-- --------------------------------------------------------------------------
create table if not exists public.shipping_methods (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  carrier text,
  price_cents int not null check (price_cents >= 0),
  estimated_days text,
  provinces text[] not null default '{}',
  kind text not null check (kind in ('flat', 'pickup')),
  is_active boolean not null default true,
  is_demo boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tax_rates (
  id uuid primary key default gen_random_uuid(),
  province text not null,
  label text not null,
  rate numeric(6,5) not null check (rate >= 0 and rate < 1),
  is_active boolean not null default true,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_tax_rates_province on public.tax_rates(province);

-- --------------------------------------------------------------------------
-- Orders, Payments (Stripe), Refunds, Shipments (Shippo)
-- --------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid references public.profiles(id) on delete set null,
  email text not null,
  customer_name text not null,
  phone text,
  shipping_address jsonb not null,
  status text not null check (status in ('pending_payment','paid','processing','fulfilled','cancelled','refunded','partially_refunded')),
  payment_status text not null check (payment_status in ('unpaid','pending','processing','paid','failed','cancelled','refunded','partially_refunded')),
  fulfillment_status text not null check (fulfillment_status in ('unfulfilled','label_created','shipped','delivered','returned','ready_for_pickup','picked_up')),
  currency text not null default 'CAD' check (currency = 'CAD'),
  subtotal_cents int not null check (subtotal_cents >= 0),
  shipping_cents int not null check (shipping_cents >= 0),
  tax_cents int not null check (tax_cents >= 0),
  total_cents int not null check (total_cents >= 0),
  tax_breakdown jsonb not null default '[]'::jsonb,
  shipping_method jsonb,
  payment_provider text check (payment_provider = 'stripe'),
  uses_demo_config boolean not null default false,
  access_token text not null,
  idempotency_key text unique,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_orders_user on public.orders(user_id);
create index if not exists idx_orders_created on public.orders(created_at desc);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  variant_name text not null,
  sku text not null,
  image_url text,
  unit_price_cents int not null check (unit_price_cents >= 0),
  quantity int not null check (quantity > 0),
  line_total_cents int not null check (line_total_cents >= 0),
  created_at timestamptz not null default now()
);
create index if not exists idx_order_items_order on public.order_items(order_id);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null check (provider = 'stripe'),
  provider_ref text,
  provider_capture_ref text,
  status text not null check (status in ('unpaid','pending','processing','paid','failed','cancelled','refunded','partially_refunded')),
  amount_cents int not null check (amount_cents >= 0),
  currency text not null default 'CAD' check (currency = 'CAD'),
  failure_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_payments_order on public.payments(order_id);
create index if not exists idx_payments_provider_ref on public.payments(provider, provider_ref);

create table if not exists public.payment_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider = 'stripe'),
  event_id text not null,
  event_type text not null,
  payment_id uuid references public.payments(id) on delete set null,
  payload jsonb,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (provider, event_id)
);

create table if not exists public.refunds (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  amount_cents int not null check (amount_cents > 0),
  reason text,
  status text not null check (status in ('pending','succeeded','failed')),
  provider_ref text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.shipments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null default 'shippo',
  carrier text,
  service text,
  tracking_number text,
  tracking_url text,
  label_url text,
  provider_ref text,
  status text not null check (status in ('pending','label_created','in_transit','out_for_delivery','delivered','exception','returned','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_shipments_order on public.shipments(order_id);

create table if not exists public.shipment_events (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid not null references public.shipments(id) on delete cascade,
  status text not null,
  description text,
  location text,
  occurred_at timestamptz not null,
  source text not null check (source in ('provider','admin')),
  created_at timestamptz not null default now()
);

-- --------------------------------------------------------------------------
-- Phone Care & Bookings
-- --------------------------------------------------------------------------
create table if not exists public.service_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  image_url text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  category_id uuid references public.service_categories(id) on delete set null,
  name text not null,
  summary text,
  description text,
  price_note text,
  price_from_cents int check (price_from_cents is null or price_from_cents >= 0),
  duration_minutes int,
  brand_ids uuid[] not null default '{}',
  image_url text,
  is_active boolean not null default true,
  is_demo boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.device_brands (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.device_models (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.device_brands(id) on delete cascade,
  slug text not null unique,
  name text not null,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_device_models_brand on public.device_models(brand_id);

create table if not exists public.availability_slots (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  capacity int not null default 1 check (capacity > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create table if not exists public.service_bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  user_id uuid references public.profiles(id) on delete set null,
  service_id uuid not null references public.services(id) on delete restrict,
  brand_id uuid references public.device_brands(id) on delete set null,
  model_id uuid references public.device_models(id) on delete set null,
  device_other text,
  issue_description text not null,
  mode text not null check (mode in ('appointment','enquiry')),
  slot_id uuid references public.availability_slots(id) on delete set null,
  customer_name text not null,
  email text not null,
  phone text,
  preferred_contact text not null check (preferred_contact in ('email','phone')),
  status text not null check (status in ('requested','confirmed','in_progress','completed','cancelled')),
  admin_notes text,
  access_token text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_bookings_user on public.service_bookings(user_id);
create index if not exists idx_bookings_slot on public.service_bookings(slot_id);

create table if not exists public.booking_status_history (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.service_bookings(id) on delete cascade,
  status text not null,
  note text,
  changed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- --------------------------------------------------------------------------
-- Reviews, Support, Content, FAQs, Settings, Audit, Email Outbox
-- --------------------------------------------------------------------------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  author_name text not null,
  rating int not null check (rating between 1 and 5),
  title text,
  body text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.support_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  status text not null default 'new' check (status in ('new','in_progress','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.content_pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  summary text,
  body text not null,
  is_published boolean not null default true,
  is_placeholder boolean not null default false,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  topic text,
  sort_order int not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  value jsonb not null default '{}'::jsonb,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_email text,
  action text not null,
  entity text not null,
  entity_id text,
  details jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.email_outbox (
  id uuid primary key default gen_random_uuid(),
  to_email text not null,
  subject text not null,
  template text not null,
  payload jsonb,
  status text not null check (status in ('queued','sent','failed','logged')),
  provider_ref text,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- --------------------------------------------------------------------------
-- Row Level Security (RLS)
-- --------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.addresses enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_images enable row level security;
alter table public.inventory enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.payment_events enable row level security;
alter table public.refunds enable row level security;
alter table public.shipping_methods enable row level security;
alter table public.tax_rates enable row level security;
alter table public.shipments enable row level security;
alter table public.shipment_events enable row level security;
alter table public.service_categories enable row level security;
alter table public.services enable row level security;
alter table public.device_brands enable row level security;
alter table public.device_models enable row level security;
alter table public.availability_slots enable row level security;
alter table public.service_bookings enable row level security;
alter table public.booking_status_history enable row level security;
alter table public.reviews enable row level security;
alter table public.support_requests enable row level security;
alter table public.content_pages enable row level security;
alter table public.faqs enable row level security;
alter table public.site_settings enable row level security;
alter table public.audit_logs enable row level security;
alter table public.email_outbox enable row level security;

-- Public read policies for storefront catalogue & content
create policy "public_read_categories" on public.categories for select using (is_active = true or public.is_staff());
create policy "public_read_products" on public.products for select using ((status = 'active' and deleted_at is null) or public.is_staff());
create policy "public_read_variants" on public.product_variants for select using (is_active = true or public.is_staff());
create policy "public_read_images" on public.product_images for select using (true);
create policy "public_read_inventory" on public.inventory for select using (true);
create policy "public_read_service_categories" on public.service_categories for select using (is_active = true or public.is_staff());
create policy "public_read_services" on public.services for select using (is_active = true or public.is_staff());
create policy "public_read_brands" on public.device_brands for select using (is_active = true or public.is_staff());
create policy "public_read_models" on public.device_models for select using (is_active = true or public.is_staff());
create policy "public_read_slots" on public.availability_slots for select using (is_active = true or public.is_staff());
create policy "public_read_reviews" on public.reviews for select using (status = 'approved' or public.is_staff());
create policy "public_read_content" on public.content_pages for select using (is_published = true or public.is_staff());
create policy "public_read_faqs" on public.faqs for select using (is_published = true or public.is_staff());

-- Customer isolation policies
create policy "profiles_own_read" on public.profiles for select using (id = auth.uid() or public.is_staff());
create policy "profiles_own_update" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));
create policy "addresses_own_all" on public.addresses for all using (user_id = auth.uid() or public.is_staff()) with check (user_id = auth.uid() or public.is_staff());
create policy "orders_own_read" on public.orders for select using (user_id = auth.uid() or public.is_staff());
create policy "order_items_own_read" on public.order_items for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_staff()))
);
create policy "payments_own_read" on public.payments for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_staff()))
);
create policy "shipments_own_read" on public.shipments for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_staff()))
);
create policy "bookings_own_read" on public.service_bookings for select using (user_id = auth.uid() or public.is_staff());
create policy "booking_history_own_read" on public.booking_status_history for select using (
  exists (select 1 from public.service_bookings b where b.id = booking_id and (b.user_id = auth.uid() or public.is_staff()))
);

-- Staff/Admin management policies
create policy "staff_manage_categories" on public.categories for all using (public.is_staff());
create policy "staff_manage_products" on public.products for all using (public.is_staff());
create policy "staff_manage_variants" on public.product_variants for all using (public.is_staff());
create policy "staff_manage_images" on public.product_images for all using (public.is_staff());
create policy "staff_manage_inventory" on public.inventory for all using (public.is_staff());
create policy "staff_manage_orders" on public.orders for all using (public.is_staff());
create policy "staff_manage_shipments" on public.shipments for all using (public.is_staff());
create policy "staff_manage_services" on public.services for all using (public.is_staff());
create policy "staff_manage_bookings" on public.service_bookings for all using (public.is_staff());
create policy "staff_manage_content" on public.content_pages for all using (public.is_staff());
create policy "staff_manage_faqs" on public.faqs for all using (public.is_staff());
create policy "admin_manage_settings" on public.site_settings for all using (public.is_admin());
create policy "admin_read_audit" on public.audit_logs for select using (public.is_admin());
create policy "admin_manage_refunds" on public.refunds for all using (public.is_admin());
