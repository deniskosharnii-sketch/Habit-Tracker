-- Habits table
create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  name text not null,
  duration integer not null check (duration in (21, 30, 66, 90)),
  start_date date not null,
  end_date date not null,
  completed_days jsonb default '{}'::jsonb,
  archived boolean default false,
  archived_reason text,
  archived_at timestamp with time zone,
  created_at timestamp with time zone default now()
);

-- RLS policies
alter table public.habits enable row level security;

create policy "Users can view own habits"
  on public.habits for select
  using (auth.uid() = user_id);

create policy "Users can create own habits"
  on public.habits for insert
  with check (auth.uid() = user_id);

create policy "Users can update own habits"
  on public.habits for update
  using (auth.uid() = user_id);

create policy "Users can delete own habits"
  on public.habits for delete
  using (auth.uid() = user_id);

-- Indexes
create index habits_user_id_idx on public.habits(user_id);
create index habits_archived_idx on public.habits(archived);
