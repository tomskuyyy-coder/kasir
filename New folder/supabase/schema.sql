
create table if not exists public.products (
  id text primary key,
  code text not null,
  name text not null,
  category text not null,
  buy_price numeric not null default 0,
  sell_price numeric not null default 0,
  stock integer not null default 0,
  min_stock integer not null default 0,
  unit text not null default 'pcs',
  image text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.stock_movements (
  id text primary key,
  product_id text references public.products(id) on delete cascade,
  movement_type text not null,
  qty integer not null,
  balance_after integer not null,
  unit_cost numeric not null default 0,
  supplier text default '',
  note text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id text primary key,
  receipt_no text not null unique,
  source text not null,
  payment_method text not null,
  customer_name text default 'Pelanggan Umum',
  items jsonb not null default '[]'::jsonb,
  subtotal numeric not null default 0,
  discount_amount numeric not null default 0,
  tax_amount numeric not null default 0,
  total numeric not null default 0,
  paid_amount numeric not null default 0,
  change_amount numeric not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.open_pos (
  id text primary key,
  title text not null,
  category text not null,
  unit text not null default 'pcs',
  buy_price numeric not null default 0,
  price numeric not null default 0,
  dp_type text not null default 'nominal',
  dp_value numeric not null default 0,
  quota integer not null default 10,
  close_date date,
  eta_date date,
  status text not null default 'Dibuka',
  description text default '',
  orders jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.chat_conversations (
  id text primary key,
  customer_name text not null,
  phone text default '',
  address text default '',
  unread_count integer not null default 0,
  draft_items jsonb not null default '[]'::jsonb,
  last_message_at timestamptz not null default now()
);

create table if not exists public.chat_messages (
  id text primary key,
  conversation_id text references public.chat_conversations(id) on delete cascade,
  sender text not null, -- 'admin' | 'customer' | 'system'
  msg_type text not null default 'text', -- 'text' | 'product' | 'system'
  text text default '',
  product_id text,
  created_at timestamptz not null default now()
);

-- Aktifkan Realtime untuk tabel chat
alter publication supabase_realtime add table public.chat_conversations;
alter publication supabase_realtime add table public.chat_messages;