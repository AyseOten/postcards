-- Postcards: the first schema (Phase 4 spec §4, §5.1; ADR 0028).
-- One table per collection the app keeps on the device. Every row belongs to one user and carries
-- updated_at (newest wins) and deleted_at (a deletion is synced as a tombstone). Checks mirror the
-- validators in packages/core; the server never trusts the client alone.
-- Applied once to the Supabase project; never edit an applied migration, add a new one.

-- ---------- Profiles ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  -- ADR 0014: changed only by the server (service_role); clients cannot write it.
  plan text not null default 'free' check (plan in ('free', 'premium')),
  locale text check (locale in ('tr', 'en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- A profile for every new account, made by the database, not the client.
create function public.handle_new_user() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- What the user owns ----------
create table public.country_marks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  status text not null check (status in ('visited', 'lived', 'wishlist')),
  first_visit_year int check (first_visit_year between 1900 and 2100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, country_code)
);

create table public.ratings (
  user_id uuid not null references public.profiles (id) on delete cascade,
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  -- {"food": 5, "nature": 4}: categories and 1–5 scores are checked by checkRating on read.
  scores jsonb not null default '{}' check (jsonb_typeof(scores) = 'object'),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, country_code)
);

create table public.travel_lists (
  user_id uuid not null references public.profiles (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 64),
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  kind text not null check (kind in ('buy', 'eat', 'see', 'route')),
  title text check (char_length(title) <= 60),
  -- Items in screen order, edited with the list as one record (ADR 0028).
  items jsonb not null default '[]'
    check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) <= 50),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

create table public.memories (
  user_id uuid not null references public.profiles (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 64),
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  date text check (date ~ '^\d{4}(-(0[1-9]|1[0-2]))?$'),
  text text not null check (char_length(btrim(text)) between 1 and 2000),
  companions text[] not null default '{}'
    check (cardinality(companions) <= 10),
  places text check (char_length(places) <= 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

create table public.trips (
  user_id uuid not null references public.profiles (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 64),
  title text not null check (char_length(btrim(title)) between 1 and 60),
  -- Upcoming dates never leave the owner's rows (ARCHITECTURE §13): no policy shares trips.
  start_date date,
  end_date date check (end_date is null or start_date is null or end_date >= start_date),
  stops jsonb not null default '[]'
    check (jsonb_typeof(stops) = 'array' and jsonb_array_length(stops) <= 30),
  flights jsonb not null default '[]'
    check (jsonb_typeof(flights) = 'array' and jsonb_array_length(flights) <= 50),
  expenses jsonb not null default '[]'
    check (jsonb_typeof(expenses) = 'array' and jsonb_array_length(expenses) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

create table public.preferences (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  -- Theme, map view, home currency…: checked by the preferences repository on read.
  data jsonb not null default '{}' check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now()
);

-- Pulling "changes since the last sync" reads by user and updated_at.
create index country_marks_sync on public.country_marks (user_id, updated_at);
create index ratings_sync on public.ratings (user_id, updated_at);
create index travel_lists_sync on public.travel_lists (user_id, updated_at);
create index memories_sync on public.memories (user_id, updated_at);
create index trips_sync on public.trips (user_id, updated_at);

-- ---------- Row Level Security ----------
-- Guests (anon) get nothing. A signed-in user reads and writes only their own rows.
revoke all on all tables in schema public from anon;

alter table public.profiles enable row level security;
alter table public.country_marks enable row level security;
alter table public.ratings enable row level security;
alter table public.travel_lists enable row level security;
alter table public.memories enable row level security;
alter table public.trips enable row level security;
alter table public.preferences enable row level security;

create policy "own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "own profile update" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
-- Clients may change only the locale; plan and ids belong to the server (ADR 0014).
revoke insert, update, delete on public.profiles from authenticated;
grant update (locale, updated_at) on public.profiles to authenticated;

do $$
declare
  t text;
begin
  foreach t in array array['country_marks', 'ratings', 'travel_lists', 'memories', 'trips', 'preferences']
  loop
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))',
      t
    );
  end loop;
end;
$$;
