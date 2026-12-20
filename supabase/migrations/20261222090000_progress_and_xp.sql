-- Milestone 3: challenge rubrics, saved progress, submission history and the XP ledger.

alter table public.problems
  add column milestones text[] not null default '{}',
  add column rubric jsonb not null default '[]' check (jsonb_typeof(rubric) = 'array');
-- Which rubric part a hidden test belongs to (1 = first). Null for ordinary problems.
alter table public.problem_tests add column part smallint check (part > 0);

create table public.submissions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  problem_id text not null references public.problems (id),
  verdict text not null check (verdict in (
    'accepted', 'wrong_answer', 'compile_error', 'runtime_error', 'time_limit', 'memory_limit', 'output_limit')),
  passed smallint not null check (passed >= 0),
  total smallint not null check (total > 0 and total >= passed),
  created_at timestamptz not null default now()
);
comment on table public.submissions is 'Results only. Source code is never stored.';
create index submissions_user_time_idx on public.submissions (user_id, created_at desc);

create table public.problem_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  problem_id text not null references public.problems (id),
  attempts integer not null default 0 check (attempts >= 0),
  best_passed smallint not null default 0,
  last_verdict text not null,
  -- Set once, by the first accepted submission, and never cleared.
  first_solved_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, problem_id)
);

create table public.xp_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  problem_id text not null references public.problems (id),
  amount integer not null check (amount > 0),
  awarded_at timestamptz not null default now(),
  -- The Monday that starts the week, in Pakistan time, for weekly rankings.
  week_start date not null default (date_trunc('week', now() at time zone 'Asia/Karachi'))::date,
  -- The guarantee behind "XP once per problem": a second award cannot be stored.
  constraint xp_once_per_problem unique (user_id, problem_id)
);
create index xp_ledger_week_idx on public.xp_ledger (week_start);

-- The ledger only grows. Rows leave it only when the whole account is deleted.
create function public.refuse_ledger_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'xp_ledger rows cannot be changed';
end;
$$;
create trigger xp_ledger_is_append_only before update on public.xp_ledger
  for each row execute function public.refuse_ledger_update();

alter table public.submissions enable row level security;
alter table public.problem_progress enable row level security;
alter table public.xp_ledger enable row level security;

revoke all on public.submissions, public.problem_progress, public.xp_ledger from anon, authenticated, service_role;
grant select on public.submissions, public.problem_progress, public.xp_ledger to authenticated;
grant select, insert on public.submissions, public.xp_ledger to service_role;
grant select, insert, update on public.problem_progress to service_role;

create policy "Students read their own submissions" on public.submissions
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Students read their own progress" on public.problem_progress
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Students read their own XP" on public.xp_ledger
  for select to authenticated using ((select auth.uid()) = user_id);

-- The one way to record a graded submission. It runs as a single transaction, so a submission can never be
-- saved without its progress, or XP without its submission. The amount comes from the problem, never from the caller.
create function public.record_submission(p_user uuid, p_problem text, p_verdict text, p_passed integer, p_total integer)
returns table (xp_awarded integer, first_solve boolean, attempts integer)
language plpgsql set search_path = '' as $$
declare
  v_amount integer;
  v_awarded integer;
  v_attempts integer;
begin
  if p_verdict = 'accepted' and p_passed <> p_total then
    raise exception 'an accepted submission must pass every test';
  end if;

  select case
      when p.id like 'B%' then (select sum((part ->> 'points')::integer) from jsonb_array_elements(p.rubric) as part)
      when p.difficulty = 'easy' then 50
      when p.difficulty = 'intermediate' then 100
      else 150
    end
    into strict v_amount from public.problems p where p.id = p_problem;

  insert into public.submissions (user_id, problem_id, verdict, passed, total)
  values (p_user, p_problem, p_verdict, p_passed, p_total);

  insert into public.problem_progress as g (user_id, problem_id, attempts, best_passed, last_verdict, first_solved_at)
  values (p_user, p_problem, 1, p_passed, p_verdict, case when p_verdict = 'accepted' then now() end)
  on conflict (user_id, problem_id) do update set
    attempts = g.attempts + 1,
    best_passed = greatest(g.best_passed, excluded.best_passed),
    last_verdict = excluded.last_verdict,
    first_solved_at = coalesce(g.first_solved_at, excluded.first_solved_at),
    updated_at = now()
  returning g.attempts into v_attempts;

  if p_verdict = 'accepted' then
    insert into public.xp_ledger (user_id, problem_id, amount) values (p_user, p_problem, v_amount)
    on conflict on constraint xp_once_per_problem do nothing
    returning amount into v_awarded;
  end if;

  return query select coalesce(v_awarded, 0), v_awarded is not null, v_attempts;
end;
$$;
revoke execute on function public.record_submission(uuid, text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.record_submission(uuid, text, text, integer, integer) to service_role;

-- Lets a student reread an explanation, but only for a problem they have already solved.
create function public.my_editorial(p_problem text) returns text
language sql stable security definer set search_path = '' as $$
  select k.editorial
  from public.problem_keys k
  join public.problem_progress g on g.problem_id = k.problem_id
  where k.problem_id = p_problem and g.user_id = (select auth.uid()) and g.first_solved_at is not null;
$$;
revoke execute on function public.my_editorial(text) from public, anon;
grant execute on function public.my_editorial(text) to authenticated;
