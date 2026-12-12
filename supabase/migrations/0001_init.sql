-- mebel.mudin — Supabase sxemasi
-- Supabase SQL Editor'da bir marta ishga tushiring.

create extension if not exists "pgcrypto";

create table if not exists settings (
  key text primary key,
  value jsonb
);

create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text,
  icon text,
  color text,
  description text,
  sort int default 0,
  visible boolean default true,
  created_at timestamptz default now()
);

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null,
  unit text not null default 'm2',
  cost_price numeric default 0,
  sale_price numeric default 0,
  color text,
  finish text,
  sku text,
  stock numeric,
  active boolean default true,
  created_at timestamptz default now()
);

create table if not exists templates (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references categories(id) on delete cascade,
  name text not null,
  kind text not null,
  description text,
  base_price numeric default 0,
  config jsonb,
  popular boolean default false,
  visible boolean default true,
  sort int default 0,
  created_at timestamptz default now()
);

create table if not exists services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  price_from numeric default 0,
  icon text,
  visible boolean default true,
  sort int default 0,
  created_at timestamptz default now()
);

create table if not exists clients (
  id uuid primary key default gen_random_uuid(),
  tg_id bigint unique,
  first_name text,
  last_name text,
  username text,
  phone text,
  blocked boolean default false,
  created_at timestamptz default now()
);

create table if not exists workers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text,
  role text,
  login text unique,
  password_hash text,
  active boolean default true,
  tg_chat_id bigint,
  color text,
  bio text,
  salary_note text,
  created_at timestamptz default now()
);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  number int,
  client_id uuid references clients(id) on delete set null,
  type text,
  template_id uuid,
  service_id uuid,
  title text,
  config jsonb,
  items jsonb,
  estimated_total numeric,
  cost_total numeric,
  final_price numeric,
  deadline date,
  status text default 'new',
  payment_method text,
  payment_status text default 'unpaid',
  paid_amount numeric default 0,
  phone text,
  address text,
  note text,
  visit_time text,
  admin_note text,
  worker_ids jsonb default '[]'::jsonb,
  stage text,
  history jsonb default '[]'::jsonb,
  preview text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders(id) on delete cascade,
  worker_id uuid references workers(id) on delete cascade,
  title text,
  status text default 'todo',
  due date,
  note text,
  created_at timestamptz default now()
);

create table if not exists broadcasts (
  id uuid primary key default gen_random_uuid(),
  kind text,
  title text,
  text text,
  image_file_id text,
  image_url text,
  button_text text,
  button_url text,
  show_in_app boolean default true,
  sent_count int default 0,
  failed_count int default 0,
  status text default 'draft',
  created_at timestamptz default now()
);

create table if not exists support_messages (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references clients(id) on delete cascade,
  sender text,
  text text,
  read boolean default false,
  created_at timestamptz default now()
);

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  kind text,
  title text,
  body text,
  link text,
  read boolean default false,
  created_at timestamptz default now()
);

create index if not exists orders_client_idx on orders(client_id);
create index if not exists orders_status_idx on orders(status);
create index if not exists support_client_idx on support_messages(client_id);

-- Xavfsizlik: jadvallar faqat server (service_role) orqali o'qiladi
alter table settings enable row level security;
alter table categories enable row level security;
alter table products enable row level security;
alter table templates enable row level security;
alter table services enable row level security;
alter table clients enable row level security;
alter table workers enable row level security;
alter table orders enable row level security;
alter table tasks enable row level security;
alter table broadcasts enable row level security;
alter table support_messages enable row level security;
alter table notifications enable row level security;

-- Server (service_role) uchun ruxsatlar. Yangi loyihalarda avtomatik berilmaydi.
grant usage on schema public to service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
