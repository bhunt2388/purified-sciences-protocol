-- =============================================================
-- Purified Sciences Protocol — Database Schema
-- =============================================================

-- 1. users
create table if not exists public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now(),
  age_range text,
  gender text,
  experience_level text,
  goals jsonb default '[]'::jsonb,
  ai_mode text not null default 'research',
  data_sharing_consent boolean not null default false
);

alter table public.users enable row level security;

create policy "Users can view own row" on public.users
  for select using (auth.uid() = id);
create policy "Users can insert own row" on public.users
  for insert with check (auth.uid() = id);
create policy "Users can update own row" on public.users
  for update using (auth.uid() = id);
create policy "Users can delete own row" on public.users
  for delete using (auth.uid() = id);

-- 2. protocols
create table if not exists public.protocols (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  is_active boolean not null default true,
  cycle_length_weeks int,
  start_date date,
  end_date date
);

alter table public.protocols enable row level security;

create policy "Protocols select own" on public.protocols
  for select using (auth.uid() = user_id);
create policy "Protocols insert own" on public.protocols
  for insert with check (auth.uid() = user_id);
create policy "Protocols update own" on public.protocols
  for update using (auth.uid() = user_id);
create policy "Protocols delete own" on public.protocols
  for delete using (auth.uid() = user_id);

-- 3. protocol_compounds
create table if not exists public.protocol_compounds (
  id uuid primary key default gen_random_uuid(),
  protocol_id uuid not null references public.protocols (id) on delete cascade,
  compound_name text not null,
  dose_amount numeric not null,
  dose_unit text not null,
  frequency text not null,
  route text not null,
  times_per_day int not null default 1,
  days_of_week jsonb default '[]'::jsonb
);

alter table public.protocol_compounds enable row level security;

create policy "Protocol compounds select own" on public.protocol_compounds
  for select using (
    exists (
      select 1 from public.protocols p
      where p.id = protocol_compounds.protocol_id
        and p.user_id = auth.uid()
    )
  );
create policy "Protocol compounds insert own" on public.protocol_compounds
  for insert with check (
    exists (
      select 1 from public.protocols p
      where p.id = protocol_compounds.protocol_id
        and p.user_id = auth.uid()
    )
  );
create policy "Protocol compounds update own" on public.protocol_compounds
  for update using (
    exists (
      select 1 from public.protocols p
      where p.id = protocol_compounds.protocol_id
        and p.user_id = auth.uid()
    )
  );
create policy "Protocol compounds delete own" on public.protocol_compounds
  for delete using (
    exists (
      select 1 from public.protocols p
      where p.id = protocol_compounds.protocol_id
        and p.user_id = auth.uid()
    )
  );

-- 4. dose_logs
create table if not exists public.dose_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  protocol_compound_id uuid not null references public.protocol_compounds (id) on delete cascade,
  compound_name text not null,
  dose_amount numeric not null,
  dose_unit text not null,
  logged_at timestamptz not null default now(),
  status text not null default 'logged',
  notes text
);

alter table public.dose_logs enable row level security;

create policy "Dose logs select own" on public.dose_logs
  for select using (auth.uid() = user_id);
create policy "Dose logs insert own" on public.dose_logs
  for insert with check (auth.uid() = user_id);
create policy "Dose logs update own" on public.dose_logs
  for update using (auth.uid() = user_id);
create policy "Dose logs delete own" on public.dose_logs
  for delete using (auth.uid() = user_id);

-- 5. inventory
create table if not exists public.inventory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  compound_name text not null,
  quantity_remaining numeric not null default 0,
  quantity_unit text not null,
  vial_count int not null default 0,
  last_updated timestamptz not null default now(),
  reorder_threshold_days int not null default 14
);

alter table public.inventory enable row level security;

create policy "Inventory select own" on public.inventory
  for select using (auth.uid() = user_id);
create policy "Inventory insert own" on public.inventory
  for insert with check (auth.uid() = user_id);
create policy "Inventory update own" on public.inventory
  for update using (auth.uid() = user_id);
create policy "Inventory delete own" on public.inventory
  for delete using (auth.uid() = user_id);

-- 6. ai_conversations
create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  mode text not null default 'research',
  messages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.ai_conversations enable row level security;

create policy "AI conversations select own" on public.ai_conversations
  for select using (auth.uid() = user_id);
create policy "AI conversations insert own" on public.ai_conversations
  for insert with check (auth.uid() = user_id);
create policy "AI conversations update own" on public.ai_conversations
  for update using (auth.uid() = user_id);
create policy "AI conversations delete own" on public.ai_conversations
  for delete using (auth.uid() = user_id);

-- 7. reorder_events
create table if not exists public.reorder_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  compound_name text not null,
  trigger_type text not null,
  vendor_shown jsonb default '[]'::jsonb,
  clicked_vendor text,
  created_at timestamptz not null default now()
);

alter table public.reorder_events enable row level security;

create policy "Reorder events select own" on public.reorder_events
  for select using (auth.uid() = user_id);
create policy "Reorder events insert own" on public.reorder_events
  for insert with check (auth.uid() = user_id);
create policy "Reorder events update own" on public.reorder_events
  for update using (auth.uid() = user_id);
create policy "Reorder events delete own" on public.reorder_events
  for delete using (auth.uid() = user_id);

-- 8. shop_clicks
create table if not exists public.shop_clicks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users (id) on delete set null,
  compound_name text not null,
  vendor_name text not null,
  vendor_url text not null,
  clicked_at timestamptz not null default now()
);

alter table public.shop_clicks enable row level security;

-- shop_clicks: anyone can insert (anonymous tracking), owners can read their own
create policy "Shop clicks insert for anyone" on public.shop_clicks
  for insert with check (true);
create policy "Shop clicks select own" on public.shop_clicks
  for select using (auth.uid() = user_id);
