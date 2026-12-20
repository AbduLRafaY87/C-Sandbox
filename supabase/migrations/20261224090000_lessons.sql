-- Milestone 5: lessons, and a topic status calculated from each student's own submissions.

create table public.lessons (
  topic_slug text primary key references public.topics (slug),
  minutes smallint not null check (minutes between 1 and 30),
  objectives text[] not null check (cardinality(objectives) > 0),
  explanation text not null,
  syntax text not null,
  example_code text not null,
  example_input text,
  -- Null when the example is a plan in pseudocode, which cannot be run.
  example_output text,
  steps text[] not null,
  mistakes jsonb not null check (jsonb_typeof(mistakes) = 'array'),
  checks jsonb not null check (jsonb_typeof(checks) = 'array')
);
alter table public.lessons enable row level security;
revoke all on public.lessons from anon, authenticated;
grant select on public.lessons to authenticated;
create policy "Signed-in students read lessons" on public.lessons for select to authenticated using (true);

-- Other topics a problem also practises. Together with topic_slug this is a topic's practice set.
alter table public.problems add column related_topics text[] not null default '{}';

-- One row per topic for the caller. It runs with the caller's rights, so row-level security applies.
--   new       nothing submitted yet
--   strong    at least two problems solved, at least 60% of the topic's main problems, and none stuck
--   practice  stuck on a problem (three or more tries without solving it), or two problems left unsolved
--   learning  everything else
-- Trouble with a problem counts against its main topic only. Otherwise a recursion problem would also mark
-- "functions" as weak. Solving it counts as evidence for every topic it practises.
create function public.my_topics()
returns table (topic_slug text, total integer, solved integer, status text, common_problem text)
language sql stable set search_path = '' as $$
  with practice as (
    select t.slug, p.id,
      -- A topic without problems of its own, such as pseudocode, is measured by the problems that use it.
      p.topic_slug = t.slug or not exists (select 1 from public.problems o where o.topic_slug = t.slug) as main
    from public.topics t join public.problems p on p.topic_slug = t.slug or t.slug = any (p.related_topics)
  ),
  mine as (
    select s.slug, s.id, s.main, g.attempts, g.first_solved_at is not null as done
    from practice s
    left join public.problem_progress g on g.problem_id = s.id and g.user_id = (select auth.uid())
  ),
  counted as (
    select m.slug,
      count(*) filter (where m.main) as main_total,
      count(*) filter (where m.main and m.done) as main_done, count(*) filter (where m.done) as all_done,
      count(*) filter (where m.main and m.attempts is not null) as tried,
      count(*) filter (where m.main and not m.done and m.attempts is not null) as unsolved,
      count(*) filter (where m.main and not m.done and m.attempts >= 3) as stuck
    from mine m group by m.slug
  ),
  -- The kind of failure that keeps coming back in this topic: at least three of the last ten submissions.
  recent as (
    select m.slug, u.verdict, row_number() over (partition by m.slug order by u.created_at desc, u.id desc) as n
    from mine m join public.submissions u on u.problem_id = m.id and u.user_id = (select auth.uid())
    where m.main and not m.done
  ),
  failures as (
    select distinct on (r.slug) r.slug, r.verdict from recent r
    where r.n <= 10 and r.verdict <> 'accepted'
    group by r.slug, r.verdict having count(*) >= 3
    order by r.slug, count(*) desc, r.verdict
  )
  select t.slug,
    coalesce(c.main_total, 0)::integer,
    coalesce(c.main_done, 0)::integer,
    case
      when coalesce(c.tried, 0) = 0 then 'new'
      when c.stuck > 0 or c.unsolved >= 2 then 'practice'
      when c.all_done >= 2 and c.main_done * 10 >= c.main_total * 6 then 'strong'
      else 'learning'
    end,
    f.verdict
  from public.topics t
  left join counted c on c.slug = t.slug
  left join failures f on f.slug = t.slug
  order by t.position;
$$;
revoke execute on function public.my_topics() from public, anon;
grant execute on function public.my_topics() to authenticated;
