-- Milestone 2: the problem library, its private answer key, and runner rate limits.

create table public.problems (
  id text primary key check (id ~ '^(C(0[0-9]{2}|100)|B00[1-3])$'),
  position smallint not null check (position > 0),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  topic_slug text not null references public.topics (slug),
  mode text not null check (mode in ('program', 'function', 'bugfix', 'trace')),
  difficulty text not null check (difficulty in ('easy', 'intermediate', 'advanced')),
  difficulty_reason text not null,
  language text not null check (language in ('c', 'cpp')),
  estimated_minutes smallint not null check (estimated_minutes between 1 and 60),
  objective text not null,
  statement text not null,
  input_format text not null,
  output_format text not null,
  constraints text[] not null default '{}',
  samples jsonb not null default '[]' check (jsonb_typeof(samples) = 'array'),
  starter_code text not null,
  hints text[] not null check (cardinality(hints) > 0),
  source_refs text[] not null check (cardinality(source_refs) > 0),
  published boolean not null default false
);
create index problems_topic_idx on public.problems (topic_slug);

-- The answer key. No browser role is granted anything on these two tables, and row-level security
-- has no policies, so a future accidental grant would still expose nothing.
create table public.problem_keys (
  problem_id text primary key references public.problems (id) on delete cascade,
  -- For function problems: the main() wrapped around the student's code at {{STUDENT_CODE}}.
  harness text check (harness is null or position('{{STUDENT_CODE}}' in harness) > 0),
  -- For trace problems: the program's exact output.
  trace_answer text,
  editorial text not null
);

create table public.problem_tests (
  problem_id text not null references public.problems (id) on delete cascade,
  position smallint not null check (position > 0),
  stdin text not null,
  expected_output text not null,
  primary key (problem_id, position)
);

-- Fixed-window counters, written only by the Edge Functions.
create table public.rate_limits (
  key text primary key,
  window_start timestamptz not null,
  used integer not null
);

alter table public.problems enable row level security;
alter table public.problem_keys enable row level security;
alter table public.problem_tests enable row level security;
alter table public.rate_limits enable row level security;

revoke all on public.problems, public.problem_keys, public.problem_tests, public.rate_limits from anon, authenticated;
grant select on public.problems to authenticated;
grant select on public.problems, public.problem_keys, public.problem_tests to service_role;
grant select, insert, update, delete on public.rate_limits to service_role;

create policy "Signed-in students read published problems" on public.problems
  for select to authenticated using (published);

-- Counts one use of a key and reports whether it is still within the limit.
create function public.consume_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql set search_path = '' as $$
declare
  v_cutoff timestamptz := now() - make_interval(secs => p_window_seconds);
  v_used integer;
begin
  insert into public.rate_limits as r (key, window_start, used) values (p_key, now(), 1)
  on conflict (key) do update set
    used = case when r.window_start <= v_cutoff then 1 else r.used + 1 end,
    window_start = case when r.window_start <= v_cutoff then now() else r.window_start end
  returning used into v_used;

  -- Occasionally clear out keys nobody has used for a day.
  if random() < 0.01 then
    delete from public.rate_limits where window_start < now() - interval '1 day' and key <> p_key;
  end if;
  return v_used <= p_limit;
end;
$$;
revoke execute on function public.consume_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, integer, integer) to service_role;
