-- Milestone 1: student profiles and read-only curriculum reference data.

-- Supabase grants broad table privileges to browser roles by default. Remove them for tables
-- created by later migrations too, so every grant in this project is deliberate.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  -- Stable avatar input that is safe to publish: it does not reveal the auth user id.
  avatar_seed text not null default md5(gen_random_uuid()::text),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint display_name_length check (char_length(display_name) between 2 and 24),
  constraint display_name_trimmed check (display_name = btrim(display_name)),
  -- Control, zero-width and bidirectional characters can hide or disguise a name.
  constraint display_name_visible check (
    display_name !~ E'[\\x01-\\x1F\\x7F-\\u00A0\\u00AD\\u200B-\\u200F\\u2028-\\u202E\\u2060-\\u2069\\uFEFF]'
  )
);

comment on table public.profiles is 'One row per student. Names are not unique; the id is the identity.';

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

-- Column grants: a browser can never write avatar_seed, timestamps or another id.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant insert (id, display_name) on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;

create policy "Students read their own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "Students create their own profile" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);
create policy "Students rename themselves" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Curriculum reference data, loaded from supabase/seed.sql.
create table public.manual_sources (
  id text primary key check (id ~ '^L[0-9]{2}$'),
  lab_number smallint not null unique check (lab_number > 0),
  original_filename text not null unique,
  title text not null,
  page_count smallint not null check (page_count > 0),
  sha256 text not null unique check (sha256 ~ '^[0-9a-f]{64}$'),
  dated_on date
);

create table public.topics (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  -- Deferrable so a reseed can reorder topics.
  position smallint not null check (position > 0),
  name text not null,
  summary text not null,
  language text not null check (language in ('none', 'c', 'cpp')),
  source_refs text[] not null check (cardinality(source_refs) > 0),
  constraint topics_position_unique unique (position) deferrable initially deferred
);

alter table public.manual_sources enable row level security;
alter table public.topics enable row level security;

revoke all on public.manual_sources, public.topics from anon, authenticated;
grant select on public.manual_sources, public.topics to authenticated;

create policy "Signed-in students read manuals" on public.manual_sources
  for select to authenticated using (true);
create policy "Signed-in students read topics" on public.topics
  for select to authenticated using (true);
