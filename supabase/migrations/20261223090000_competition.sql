-- Milestone 4: rankings, personal standing, records and achievements. Everything is calculated from the
-- XP ledger, submissions and progress, so there is no score that could drift or be edited.

-- Lets the site owner hide an offensive name. The student keeps their rank and XP.
alter table public.profiles add column name_hidden boolean not null default false;
comment on column public.profiles.name_hidden is 'Set by the site owner. Rankings then show "Hidden name".';

-- The Monday that starts the week of a moment, in Pakistan time. One definition for awards and rankings.
create function public.week_start_of(p_at timestamptz) returns date
language sql immutable set search_path = '' as $$
  select (date_trunc('week', p_at at time zone 'Asia/Karachi'))::date;
$$;
revoke execute on function public.week_start_of(timestamptz) from public, anon;
grant execute on function public.week_start_of(timestamptz) to authenticated, service_role;
alter table public.xp_ledger alter column week_start set default public.week_start_of(now());

-- Totals per student for one period. Internal: it contains user ids, so no browser role may call it.
create function public.standings(p_period text)
returns table (user_id uuid, xp integer, problems integer, challenges integer, place integer, reached_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select l.user_id, sum(l.amount)::integer,
    (count(*) filter (where l.problem_id like 'C%'))::integer,
    (count(*) filter (where l.problem_id like 'B%'))::integer,
    -- Equal XP shares a place: 1, 2, 2, 4.
    (rank() over (order by sum(l.amount) desc))::integer,
    max(l.awarded_at)
  from public.xp_ledger l
  -- A student without a profile has no name to show.
  join public.profiles p on p.id = l.user_id
  where p_period = 'all' or (p_period = 'week' and l.week_start = public.week_start_of(now()))
  group by l.user_id;
$$;
revoke execute on function public.standings(text) from public, anon, authenticated, service_role;

-- The public ranking: the top places, plus the caller's own row when it is further down.
-- It returns names, avatars and totals only. There are no ids, emails or timestamps.
create function public.leaderboard(p_period text, p_limit integer default 50)
returns table (place integer, display_name text, avatar_seed text, xp integer, problems integer, challenges integer, is_me boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_period not in ('all', 'week') then
    raise exception 'unknown period';
  end if;
  return query
    select t.place, case when p.name_hidden then 'Hidden name' else p.display_name end, p.avatar_seed,
      t.xp, t.problems, t.challenges, t.user_id = (select auth.uid())
    from (
      -- Within a shared place, whoever got there first is listed first.
      select s.*, row_number() over (order by s.place, s.reached_at, s.user_id) as line from public.standings(p_period) s
    ) t
    join public.profiles p on p.id = t.user_id
    where t.line <= least(greatest(p_limit, 1), 100) or t.user_id = (select auth.uid())
    order by t.line;
end;
$$;
revoke execute on function public.leaderboard(text, integer) from public, anon;
grant execute on function public.leaderboard(text, integer) to authenticated;

-- The caller's place, and how much XP the next place up has more than them.
create function public.my_standing(p_period text)
returns table (xp integer, place integer, students integer, next_place integer, gap integer)
language sql stable security definer set search_path = '' as $$
  with s as (select * from public.standings(p_period)),
  me as (select * from s where user_id = (select auth.uid())),
  above as (select s.place, s.xp from s, me where s.xp > me.xp order by s.xp limit 1)
  select coalesce((select me.xp from me), 0), (select me.place from me), (select count(*)::integer from s),
    (select above.place from above), (select above.xp - me.xp from above, me);
$$;
revoke execute on function public.my_standing(text) from public, anon;
grant execute on function public.my_standing(text) to authenticated;

-- Personal bests. A practice day is a day in Pakistan time with at least one submission, right or wrong.
-- These two functions run with the caller's own rights, so row-level security limits them to their own rows.
create function public.my_records()
returns table (practice_days integer, longest_run integer, best_week_xp integer)
language sql stable set search_path = '' as $$
  with days as (
    select distinct (created_at at time zone 'Asia/Karachi')::date as day from public.submissions
    where user_id = (select auth.uid())
  ),
  -- Days in a row share the same value of (day - position).
  runs as (select count(*) as length from (select day - (row_number() over (order by day))::integer as run from days) d group by run),
  weeks as (select sum(amount) as xp from public.xp_ledger where user_id = (select auth.uid()) group by week_start)
  select (select count(*)::integer from days), coalesce((select max(length)::integer from runs), 0),
    coalesce((select max(xp)::integer from weeks), 0);
$$;
revoke execute on function public.my_records() from public, anon;
grant execute on function public.my_records() to authenticated;

-- Every badge with the caller's progress. earned_at is null until the goal is reached.
create function public.my_achievements()
returns table (slug text, progress integer, goal integer, earned_at timestamptz)
language sql stable set search_path = '' as $$
  with solved as (
    select p.id, p.topic_slug, p.difficulty, p.id like 'B%' as big, g.first_solved_at as at,
      row_number() over (partition by p.id like 'B%' order by g.first_solved_at, p.id) as nth
    from public.problem_progress g join public.problems p on p.id = g.problem_id
    where g.user_id = (select auth.uid()) and g.first_solved_at is not null
  ),
  practice as (select * from solved where not big),
  tries as (
    select s.id, s.at, (select count(*) from public.submissions u
      where u.user_id = (select auth.uid()) and u.problem_id = s.id and u.created_at <= s.at) as n
    from solved s
  ),
  days as (
    select day, first_at, row_number() over (order by day) as nth from (
      select (created_at at time zone 'Asia/Karachi')::date as day, min(created_at) as first_at
      from public.submissions where user_id = (select auth.uid()) group by 1
    ) d
  ),
  topics as (
    select t.topic_slug, t.size, (select count(*) from practice s where s.topic_slug = t.topic_slug) as done,
      (select max(s.at) from practice s where s.topic_slug = t.topic_slug) as at
    from (select topic_slug, count(*) as size from public.problems where id like 'C%' group by topic_slug) t
  ),
  best_topic as (select * from topics order by done = size desc, case when done = size then at end, done::numeric / size desc, size limit 1),
  badges (position, slug, progress, goal, at) as (
    select 1, 'first-solve', (select count(*) from practice), 1, (select at from practice where nth = 1)
    union all select 2, 'ten-solved', (select count(*) from practice), 10, (select at from practice where nth = 10)
    union all select 3, 'fifty-solved', (select count(*) from practice), 50, (select at from practice where nth = 50)
    union all select 4, 'all-solved', (select count(*) from practice), 100, (select at from practice where nth = 100)
    union all select 5, 'topic-complete', coalesce((select done from best_topic), 0), coalesce((select size from best_topic), 1),
      (select at from best_topic where done = size)
    union all select 6, 'first-advanced', (select count(*) from practice where difficulty = 'advanced'), 1,
      (select min(at) from practice where difficulty = 'advanced')
    union all select 7, 'never-gave-up', (select count(*) from tries where n >= 5), 1, (select min(at) from tries where n >= 5)
    union all select 8, 'five-days', (select count(*) from days), 5, (select first_at from days where nth = 5)
    union all select 9, 'first-challenge', (select count(*) from solved where big), 1, (select at from solved where big and nth = 1)
    union all select 10, 'all-challenges', (select count(*) from solved where big), 3, (select at from solved where big and nth = 3)
  )
  select b.slug, least(b.progress, b.goal)::integer, b.goal::integer, b.at from badges b order by b.position;
$$;
revoke execute on function public.my_achievements() from public, anon;
grant execute on function public.my_achievements() to authenticated;
