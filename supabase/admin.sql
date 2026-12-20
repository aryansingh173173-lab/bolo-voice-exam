-- Admin panel data for the Supabase project "voice" (run once in the SQL editor).
-- One row per talk: numbers only (no words, no audio), written by the child's own
-- signed-in browser (src/lib/telemetry.ts) and read by admins (src/admin/).

create table if not exists public.talks (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  username text,
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  ended_at timestamptz,
  status text not null default 'in_progress' check (status in ('in_progress', 'finished', 'left')),
  stage text not null default 'hello',
  lang text, grade int, subject text, acharya text,
  more boolean not null default false,
  voice text, input text, device text,
  questions int not null default 0, answered int not null default 0,
  correct int not null default 0, helped int not null default 0, wrong int not null default 0, skipped int not null default 0,
  duration_ms int not null default 0,
  acharya_lines int not null default 0, acharya_chars int not null default 0,
  child_turns int not null default 0, voice_turns int not null default 0, tap_turns int not null default 0,
  silences int not null default 0, unclear int not null default 0, repeats int not null default 0,
  listen_ms int not null default 0, child_words int not null default 0,
  chat_asked int not null default 0, chat_used int not null default 0,
  answer_ms_total int not null default 0
);
-- Added 16 Dec 2026: a test's paper, its time-ups, and each Acharya's share of the talk
-- ({"tapan": {"lines", "chars", "listen_ms", "chat_asked", "chat_used"}, …}) for cost per Acharya.
alter table public.talks add column if not exists paper int;
alter table public.talks add column if not exists timed_out int not null default 0;
alter table public.talks add column if not exists by_acharya jsonb;
-- Added 18 Dec 2026: every question's result, in order ([{"i","q","s","v","ms","t"}, …]; ids and numbers only).
alter table public.talks add column if not exists answers jsonb;
create index if not exists talks_started_at on public.talks (started_at desc);
create index if not exists talks_user_id on public.talks (user_id);
alter table public.talks enable row level security;

create table if not exists public.admins (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.admins enable row level security;

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid())
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- The row always belongs to whoever is signed in, with their username; times set here.
create or replace function public.talks_stamp() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.user_id := auth.uid();
  new.username := (select n.username from public.usernames n where n.user_id = auth.uid());
  new.updated_at := now();
  if tg_op = 'UPDATE' then new.started_at := old.started_at; end if;
  return new;
end $$;
drop trigger if exists talks_stamp on public.talks;
create trigger talks_stamp before insert or update on public.talks for each row execute function public.talks_stamp();

drop policy if exists "talks insert own" on public.talks;
drop policy if exists "talks update own" on public.talks;
drop policy if exists "talks read own or admin" on public.talks;
drop policy if exists "admins read" on public.admins;
drop policy if exists "usernames admin read" on public.usernames;
create policy "talks insert own" on public.talks for insert to authenticated with check (user_id = auth.uid());
create policy "talks update own" on public.talks for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "talks read own or admin" on public.talks for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "admins read" on public.admins for select to authenticated using (public.is_admin());
create policy "usernames admin read" on public.usernames for select to authenticated using (public.is_admin());

-- The first admin. Add more with: insert into public.admins select user_id from public.usernames where username = 'user02';
insert into public.admins (user_id) select user_id from public.usernames where username = 'user01' on conflict do nothing;

-- ---- Added 20 Dec 2026: the opening (src/lib/about.ts, src/lib/places.ts) ----------------
-- What a child tells Mahacharya Ji at the start: the application, filled in by talking.
-- One row per login; the child's own row only, admins read all.
create table if not exists public.profiles (user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade, username text, name text, age int, place text, place_id text, brothers int, sisters int, siblings int, home text, lang text, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.profiles enable row level security;
create or replace function public.profiles_stamp() returns trigger language plpgsql security definer set search_path = '' as $$ begin new.user_id := auth.uid(); new.username := (select n.username from public.usernames n where n.user_id = auth.uid()); new.updated_at := now(); if tg_op = 'UPDATE' then new.created_at := old.created_at; end if; return new; end $$;
drop trigger if exists profiles_stamp on public.profiles;
create trigger profiles_stamp before insert or update on public.profiles for each row execute function public.profiles_stamp();
drop policy if exists "profiles own" on public.profiles;
drop policy if exists "profiles admin read" on public.profiles;
create policy "profiles own" on public.profiles for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "profiles admin read" on public.profiles for select to authenticated using (public.is_admin());
-- 20 Dec 2026 (later): the parents' names, what the child likes, and the answers to the Acharyas' life questions during talks and tests.
alter table public.profiles add column if not exists mother text, add column if not exists father text, add column if not exists likes text, add column if not exists more jsonb not null default '[]';
-- Places learned since content/places.ts: any signed-in child's browser may add one; only admins change or remove them.
create table if not exists public.places (id text primary key, name jsonb not null, state jsonb, alt jsonb not null default '[]', facts jsonb not null default '[]', checked boolean not null default false, learned_by uuid default auth.uid(), created_at timestamptz not null default now());
alter table public.places enable row level security;
drop policy if exists "places read" on public.places;
drop policy if exists "places learn" on public.places;
drop policy if exists "places admin change" on public.places;
drop policy if exists "places admin remove" on public.places;
create policy "places read" on public.places for select to authenticated using (true);
create policy "places learn" on public.places for insert to authenticated with check (checked = false and learned_by = auth.uid());
create policy "places admin change" on public.places for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "places admin remove" on public.places for delete to authenticated using (public.is_admin());
notify pgrst, 'reload schema';
