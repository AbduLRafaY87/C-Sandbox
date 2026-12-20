// @vitest-environment node
// Runs the real migrations and seed in an in-process Postgres and checks access as each browser role.
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

const root = path.resolve(import.meta.dirname, '..')
const ALI = '11111111-1111-4111-8111-111111111111'
const SARA = '22222222-2222-4222-8222-222222222222'
let db: PGlite

/** Runs SQL the way PostgREST does: browser role plus the caller's id, in a transaction. */
async function as<T>(role: 'anon' | 'authenticated', userId: string | null, sql: string, params: unknown[] = []) {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [userId ?? ''])
    await tx.exec(`set local role ${role}`)
    return (await tx.query<T>(sql, params)).rows
  })
}
const insert = (as_: string, id: string, name: string) =>
  as('authenticated', as_, 'insert into public.profiles (id, display_name) values ($1, $2)', [id, name])

beforeAll(async () => {
  db = new PGlite()
  // The parts of a Supabase database the migrations rely on, including its permissive default grants.
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema public, auth to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  `)
  const dir = path.join(root, 'migrations')
  for (const file of readdirSync(dir).sort()) await db.exec(readFileSync(path.join(dir, file), 'utf8'))
  await db.exec(readFileSync(path.join(root, 'seed.sql'), 'utf8'))
  await db.query('insert into auth.users (id) values ($1), ($2)', [ALI, SARA])
})
afterAll(() => db.close())
beforeEach(async () => {
  await db.exec('delete from public.profiles')
  await insert(ALI, ALI, 'Ali')
  await insert(SARA, SARA, 'Sara')
})

describe('profiles', () => {
  it('shows a student only their own row', async () => {
    expect(await as('authenticated', ALI, 'select display_name from public.profiles')).toEqual([{ display_name: 'Ali' }])
  })
  it('shows nothing to visitors who are not signed in', async () => {
    await expect(as('anon', null, 'select * from public.profiles')).rejects.toThrow(/permission denied/)
  })
  it('lets a student rename only themselves', async () => {
    const rename = 'update public.profiles set display_name = $2 where id = $1 returning display_name'
    expect(await as('authenticated', ALI, rename, [ALI, 'Ali Raza'])).toEqual([{ display_name: 'Ali Raza' }])
    expect(await as('authenticated', ALI, rename, [SARA, 'Hacked'])).toEqual([])
    expect(await as('authenticated', SARA, 'select display_name from public.profiles')).toEqual([{ display_name: 'Sara' }])
  })
  it('refuses to create a profile for someone else', async () => {
    await db.exec(`delete from public.profiles where id = '${SARA}'`)
    await expect(insert(ALI, SARA, 'Impostor')).rejects.toThrow(/row-level security/)
  })
  it.each([
    `update public.profiles set id = '${SARA}'`,
    `update public.profiles set avatar_seed = 'x'`,
    `update public.profiles set created_at = now()`,
    'delete from public.profiles',
    'truncate public.profiles',
  ])('denies: %s', async (sql) => {
    await expect(as('authenticated', ALI, sql)).rejects.toThrow(/permission denied/)
  })
  it('allows two students to share a name', async () => {
    await as('authenticated', ALI, `update public.profiles set display_name = 'Sara'`)
    expect(await db.query(`select 1 from public.profiles where display_name = 'Sara'`)).toHaveProperty('rows.length', 2)
  })
  it.each(['', 'A', ' Ali', 'a'.repeat(25), 'Ali\u0007', 'A\u200Bli', 'Ali\u202E', 'Ali\u00A0'])(
    'rejects the name %j',
    async (name) => {
      await expect(
        as('authenticated', ALI, 'update public.profiles set display_name = $1', [name]),
      ).rejects.toThrow(/check constraint/)
    },
  )
  it.each(['عبد الرافع', 'Zoë', '🙂🙂', 'Ali Raza-Khan 2'])('accepts the name %j', async (name) => {
    expect(
      await as('authenticated', ALI, 'update public.profiles set display_name = $1 returning display_name', [name]),
    ).toEqual([{ display_name: name }])
  })
})

describe('curriculum reference data', () => {
  it('is complete and readable by students', async () => {
    const [counts] = await as('authenticated', ALI, `select
      (select count(*)::int from public.manual_sources) as manuals, (select count(*)::int from public.topics) as topics`)
    expect(counts).toEqual({ manuals: 10, topics: 25 })
  })
  it.each([`update public.topics set name = 'x'`, 'delete from public.manual_sources'])('denies: %s', async (sql) => {
    await expect(as('authenticated', ALI, sql)).rejects.toThrow(/permission denied/)
  })
})

describe('problems and answer keys', () => {
  beforeAll(async () => {
    await db.exec(`
      insert into public.problem_keys (problem_id, editorial, trace_answer) values ('C003', 'Why C003 works', 'SECRET');
      insert into public.problem_tests values ('C003', 1, 'in', 'out');`)
  })
  it('lets students read published problems only', async () => {
    const ids = `select id from public.problems where id = 'C003'`
    expect(await as('authenticated', ALI, ids)).toHaveLength(1)
    await db.exec(`update public.problems set published = false where id = 'C003'`)
    expect(await as('authenticated', ALI, ids)).toHaveLength(0)
    await db.exec(`update public.problems set published = true where id = 'C003'`)
    await expect(as('anon', null, ids)).rejects.toThrow(/permission denied/)
  })
  it.each(['problem_keys', 'problem_tests', 'rate_limits'])('hides %s from every browser role', async (table) => {
    for (const role of ['anon', 'authenticated'] as const)
      await expect(as(role, role === 'anon' ? null : ALI, `select * from public.${table}`)).rejects.toThrow(/permission denied/)
  })
  it('keeps answer keys hidden even if a grant is added by mistake', async () => {
    await db.exec('grant select on public.problem_tests, public.problem_keys to authenticated')
    expect(await as('authenticated', ALI, 'select * from public.problem_tests')).toEqual([])
    expect(await as('authenticated', ALI, 'select * from public.problem_keys')).toEqual([])
    await db.exec('revoke select on public.problem_tests, public.problem_keys from authenticated')
  })
  it('does not let a browser change a problem or reset a rate limit', async () => {
    await expect(as('authenticated', ALI, `update public.problems set title = 'x'`)).rejects.toThrow(/permission denied/)
    await expect(as('authenticated', ALI, `select public.consume_rate_limit('k', 1, 60)`)).rejects.toThrow(/permission denied/)
  })
  it('counts uses inside a window and starts again after it', async () => {
    const use = async () => (await db.query<{ ok: boolean }>(`select public.consume_rate_limit('k', 2, 60) as ok`)).rows[0]!.ok
    expect([await use(), await use(), await use()]).toEqual([true, true, false])
    await db.exec(`update public.rate_limits set window_start = now() - interval '61 seconds' where key = 'k'`)
    expect(await use()).toBe(true)
  })
})

describe('progress and XP', () => {
  type Result = { xp_awarded: number; first_solve: boolean; attempts: number }
  const record = async (user: string, problem: string, verdict: string, passed: number, total = 5) =>
    (await db.query<Result>('select * from public.record_submission($1, $2, $3, $4, $5)', [user, problem, verdict, passed, total])).rows[0]
  beforeEach(() => db.exec('truncate public.submissions, public.problem_progress, public.xp_ledger'))

  it('awards XP for the first accepted solve only', async () => {
    expect(await record(ALI, 'C003', 'wrong_answer', 3)).toEqual({ xp_awarded: 0, first_solve: false, attempts: 1 })
    expect(await record(ALI, 'C003', 'accepted', 5)).toEqual({ xp_awarded: 50, first_solve: true, attempts: 2 })
    expect(await record(ALI, 'C003', 'accepted', 5)).toEqual({ xp_awarded: 0, first_solve: false, attempts: 3 })
    expect(await as('authenticated', ALI, 'select problem_id, amount from public.xp_ledger')).toEqual([{ problem_id: 'C003', amount: 50 }])
  })
  it('pays by difficulty, and by rubric for a challenge', async () => {
    const amounts = []
    for (const id of ['C001', 'C022', 'C033', 'B001']) amounts.push((await record(ALI, id, 'accepted', 5))!.xp_awarded)
    expect(amounts).toEqual([50, 100, 150, 300])
  })
  it('stays solved, and keeps the best result, after a later wrong attempt', async () => {
    await record(ALI, 'C003', 'accepted', 5)
    await record(ALI, 'C003', 'compile_error', 0)
    const [row] = await as('authenticated', ALI, 'select best_passed, last_verdict, first_solved_at is not null as solved from public.problem_progress')
    expect(row).toEqual({ best_passed: 5, last_verdict: 'compile_error', solved: true })
  })
  it('refuses an accepted result that did not pass everything', async () => {
    await expect(record(ALI, 'C003', 'accepted', 4)).rejects.toThrow(/must pass every test/)
    expect((await db.query('select 1 from public.submissions')).rows).toEqual([])
  })
  it('cannot store a second award even when the function is bypassed', async () => {
    await record(ALI, 'C003', 'accepted', 5)
    await expect(db.query(`insert into public.xp_ledger (user_id, problem_id, amount) values ($1, 'C003', 50)`, [ALI])).rejects.toThrow(/xp_once_per_problem/)
    await expect(db.exec('update public.xp_ledger set amount = 9999')).rejects.toThrow(/cannot be changed/)
  })
  it('shows each student only their own results', async () => {
    await record(ALI, 'C003', 'accepted', 5)
    for (const table of ['submissions', 'problem_progress', 'xp_ledger'])
      expect(await as('authenticated', SARA, `select * from public.${table}`)).toEqual([])
  })
  it.each([
    `insert into public.xp_ledger (user_id, problem_id, amount) values ('${ALI}', 'C001', 300)`,
    `insert into public.problem_progress (user_id, problem_id, last_verdict, first_solved_at) values ('${ALI}', 'C001', 'accepted', now())`,
    `insert into public.submissions (user_id, problem_id, verdict, passed, total) values ('${ALI}', 'C001', 'accepted', 1, 1)`,
    `update public.problem_progress set first_solved_at = now()`,
    'delete from public.xp_ledger',
    `select * from public.record_submission('${ALI}', 'C001', 'accepted', 1, 1)`,
  ])('does not let a browser cheat: %s', async (sql) => {
    await expect(as('authenticated', ALI, sql)).rejects.toThrow(/permission denied/)
  })
  it('gives an explanation only to a student who solved the problem', async () => {
    await record(ALI, 'C003', 'accepted', 5)
    await record(SARA, 'C003', 'wrong_answer', 4)
    const read = `select public.my_editorial('C003') as text`
    expect(await as('authenticated', ALI, read)).toEqual([{ text: 'Why C003 works' }])
    expect(await as('authenticated', SARA, read)).toEqual([{ text: null }])
    await expect(as('anon', null, read)).rejects.toThrow(/permission denied/)
  })
  it('starts the week on Monday in Pakistan time', async () => {
    await record(ALI, 'C003', 'accepted', 5)
    const { rows } = await db.query(`select extract(isodow from week_start)::int as day,
      week_start = date_trunc('week', awarded_at at time zone 'Asia/Karachi')::date as right_week from public.xp_ledger`)
    expect(rows).toEqual([{ day: 1, right_week: true }])
  })
})

describe('competition', () => {
  const CAROL = '33333333-3333-4333-8333-333333333333'
  const DAN = '44444444-4444-4444-8444-444444444444'
  type Row = { place: number; display_name: string; xp: number; problems: number; challenges: number; is_me: boolean }
  const award = (user: string, problem: string, amount: number, at = 'now()') =>
    db.exec(`insert into public.xp_ledger (user_id, problem_id, amount, awarded_at, week_start)
      values ('${user}', '${problem}', ${amount}, ${at}, public.week_start_of(${at}))`)
  const board = (user: string, period = 'all', limit = 50) =>
    as<Row>('authenticated', user, 'select * from public.leaderboard($1, $2)', [period, limit])
  const names = (rows: Row[]) => rows.map((r) => `${r.place} ${r.display_name} ${r.xp}`)

  beforeAll(() => db.query('insert into auth.users (id) values ($1), ($2)', [CAROL, DAN]))
  beforeEach(async () => {
    await db.exec('truncate public.submissions, public.problem_progress, public.xp_ledger')
    await insert(CAROL, CAROL, 'Carol')
    await insert(DAN, DAN, 'Dan')
  })

  it('ranks by XP, lets equal scores share a place, and leaves out students without XP', async () => {
    await award(ALI, 'C001', 50, `now() - interval '1 minute'`)
    await award(SARA, 'C002', 50, `now() - interval '2 minutes'`)
    await award(CAROL, 'B001', 300)
    expect(names(await board(ALI))).toEqual(['1 Carol 300', '2 Sara 50', '2 Ali 50'])
    await award(DAN, 'C003', 25)
    expect((await board(ALI)).at(-1)).toMatchObject({ place: 4, display_name: 'Dan' })
  })
  it('counts problems and challenges separately', async () => {
    await award(ALI, 'C001', 50)
    await award(ALI, 'C033', 150)
    await award(ALI, 'B002', 300)
    expect((await board(ALI))[0]).toMatchObject({ xp: 500, problems: 2, challenges: 1, is_me: true })
  })
  it('never exposes ids, emails or times', async () => {
    await award(SARA, 'C001', 50)
    const rows = await board(ALI)
    expect(Object.keys(rows[0]!).sort()).toEqual(['avatar_seed', 'challenges', 'display_name', 'is_me', 'place', 'problems', 'xp'])
    expect(JSON.stringify(rows)).not.toContain(SARA)
    await expect(as('authenticated', ALI, `select * from public.standings('all')`)).rejects.toThrow(/permission denied/)
    for (const call of [`leaderboard('all')`, `my_standing('all')`, 'my_records()', 'my_achievements()'])
      await expect(as('anon', null, `select * from public.${call}`)).rejects.toThrow(/permission denied/)
  })
  it('includes the caller even when they are below the limit', async () => {
    await award(CAROL, 'B001', 300)
    await award(SARA, 'C022', 100)
    await award(ALI, 'C001', 50)
    expect(names(await board(ALI, 'all', 1))).toEqual(['1 Carol 300', '3 Ali 50'])
    expect(names(await board(SARA, 'all', 1))).toEqual(['1 Carol 300', '2 Sara 100'])
  })
  it('counts only this week in the weekly ranking', async () => {
    await award(ALI, 'B001', 300, `now() - interval '8 days'`)
    await award(ALI, 'C001', 50)
    await award(SARA, 'C022', 100)
    expect(names(await board(ALI, 'week'))).toEqual(['1 Sara 100', '2 Ali 50'])
    expect(names(await board(ALI, 'all'))).toEqual(['1 Ali 350', '2 Sara 100'])
    await expect(board(ALI, 'year')).rejects.toThrow(/unknown period/)
  })
  it('changes week at midnight on Monday in Pakistan, not in UTC', async () => {
    const { rows } = await db.query(`select public.week_start_of('2026-12-20 18:59:59+00')::text as before,
      public.week_start_of('2026-12-20 19:00:00+00')::text as after`)
    expect(rows).toEqual([{ before: '2026-12-14', after: '2026-12-21' }])
  })
  it('replaces a hidden name but keeps the place, and only the owner can hide one', async () => {
    await award(SARA, 'C001', 50)
    await expect(as('authenticated', SARA, 'update public.profiles set name_hidden = false')).rejects.toThrow(/permission denied/)
    await db.exec(`update public.profiles set name_hidden = true where id = '${SARA}'`)
    expect(names(await board(ALI))).toEqual(['1 Hidden name 50'])
    await as('authenticated', SARA, `update public.profiles set display_name = 'New name'`)
    expect(names(await board(SARA))).toEqual(['1 Hidden name 50'])
  })
  it('tells a student their place and the gap to the next one', async () => {
    const standing = (user: string) => as('authenticated', user, `select * from public.my_standing('all')`)
    await award(CAROL, 'B001', 300)
    await award(SARA, 'C022', 100)
    await award(DAN, 'C023', 100)
    await award(ALI, 'C001', 50)
    expect(await standing(ALI)).toEqual([{ xp: 50, place: 4, students: 4, next_place: 2, gap: 50 }])
    expect(await standing(CAROL)).toEqual([{ xp: 300, place: 1, students: 4, next_place: null, gap: null }])
    await db.exec(`delete from public.xp_ledger where user_id = '${ALI}'`)
    expect(await standing(ALI)).toEqual([{ xp: 0, place: null, students: 3, next_place: null, gap: null }])
  })

  describe('records and badges', () => {
    const submit = (user: string, problem: string, verdict: string, at: string) =>
      db.exec(`insert into public.submissions (user_id, problem_id, verdict, passed, total, created_at)
        values ('${user}', '${problem}', '${verdict}', 0, 1, ${at})`)
    const solve = async (user: string, problem: string, at = 'now()') => {
      await submit(user, problem, 'accepted', at)
      await db.exec(`insert into public.problem_progress (user_id, problem_id, attempts, last_verdict, first_solved_at)
        values ('${user}', '${problem}', 1, 'accepted', ${at})`)
    }
    const badges = async (user: string) => {
      const rows = await as<{ slug: string; progress: number; goal: number; earned_at: Date | null }>(
        'authenticated', user, 'select * from public.my_achievements()')
      return Object.fromEntries(rows.map((r) => [r.slug, `${r.progress}/${r.goal}${r.earned_at ? ' earned' : ''}`]))
    }
    const day = (n: number) => `timestamptz '2026-11-0${n} 10:00+05'`

    it('starts every badge at zero', async () => {
      expect(await badges(ALI)).toEqual({
        'first-solve': '0/1', 'ten-solved': '0/10', 'fifty-solved': '0/50', 'all-solved': '0/100', 'topic-complete': '0/1',
        'first-advanced': '0/1', 'never-gave-up': '0/1', 'five-days': '0/5', 'first-challenge': '0/1', 'all-challenges': '0/3',
      })
    })
    it('awards badges from saved results, and only to the right student', async () => {
      for (let i = 1; i <= 10; i++) await solve(ALI, `C${String(i).padStart(3, '0')}`)
      await solve(ALI, 'C033')
      await solve(ALI, 'B001')
      expect(await badges(ALI)).toMatchObject({
        'first-solve': '1/1 earned', 'ten-solved': '10/10 earned', 'fifty-solved': '11/50', 'first-advanced': '1/1 earned',
        // C001 and C002 are the whole "program structure" topic.
        'topic-complete': '2/2 earned', 'first-challenge': '1/1 earned', 'all-challenges': '1/3',
      })
      expect((await badges(SARA))['first-solve']).toBe('0/1')
    })
    it('rewards persistence, counting only tries up to the first solve', async () => {
      for (let i = 4; i >= 1; i--) await submit(ALI, 'C003', 'wrong_answer', `now() - interval '${i} minutes'`)
      await solve(ALI, 'C003')
      expect((await badges(ALI))['never-gave-up']).toBe('1/1 earned')
      await solve(SARA, 'C003', `now() - interval '1 hour'`)
      for (let i = 1; i <= 5; i++) await submit(SARA, 'C003', 'accepted', 'now()')
      expect((await badges(SARA))['never-gave-up']).toBe('0/1')
    })
    it('counts practice days in Pakistan time and finds the longest run', async () => {
      for (const n of [1, 2, 3, 5, 6]) await submit(ALI, 'C001', 'wrong_answer', day(n))
      await submit(ALI, 'C001', 'wrong_answer', day(6))
      await award(ALI, 'C001', 50, day(1))
      await award(ALI, 'C022', 100, day(2))
      const [records] = await as('authenticated', ALI, 'select * from public.my_records()')
      expect(records).toEqual({ practice_days: 5, longest_run: 3, best_week_xp: 100 })
      expect((await badges(ALI))['five-days']).toBe('5/5 earned')
    })
  })
})

describe('lessons and topic status', () => {
  type Topic = { topic_slug: string; total: number; solved: number; status: string; common_problem: string | null }
  const topics = async (user: string) =>
    Object.fromEntries((await as<Topic>('authenticated', user, 'select * from public.my_topics()')).map((t) => [t.topic_slug, t]))
  const submit = async (user: string, problem: string, verdict: string, times = 1) => {
    for (let i = 0; i < times; i++)
      await db.query('select * from public.record_submission($1, $2, $3, $4, 1)', [user, problem, verdict, verdict === 'accepted' ? 1 : 0])
  }
  beforeEach(() => db.exec('truncate public.submissions, public.problem_progress, public.xp_ledger'))

  it('has a lesson for every topic, readable by students and not editable', async () => {
    const [row] = await as('authenticated', ALI, `select count(*)::int as topics, count(l.topic_slug)::int as lessons
      from public.topics t left join public.lessons l on l.topic_slug = t.slug`)
    expect(row).toEqual({ topics: 25, lessons: 25 })
    await expect(as('authenticated', ALI, `update public.lessons set syntax = 'x'`)).rejects.toThrow(/permission denied/)
    await expect(as('anon', null, 'select * from public.my_topics()')).rejects.toThrow(/permission denied/)
  })
  it('gives every topic at least two problems, so "strong" never rests on one answer', async () => {
    const { rows } = await db.query(`select t.slug from public.topics t join public.problems p
      on p.topic_slug = t.slug or t.slug = any (p.related_topics) group by t.slug having count(*) >= 2`)
    expect(rows).toHaveLength(25)
  })
  it('starts as new, and one solved problem is only "learning"', async () => {
    expect((await topics(ALI))['scope']).toMatchObject({ status: 'new', total: 1, solved: 0 })
    await submit(ALI, 'C067', 'accepted')
    expect((await topics(ALI))['scope']).toMatchObject({ status: 'learning', total: 1, solved: 1 })
    expect((await topics(SARA))['scope']).toMatchObject({ status: 'new', solved: 0 })
  })
  it('becomes strong after several solves in the topic', async () => {
    for (const id of ['C028', 'C029']) await submit(ALI, id, 'accepted')
    expect((await topics(ALI))['switch']!.status).toBe('learning')
    await submit(ALI, 'C030', 'accepted')
    expect((await topics(ALI))['switch']).toMatchObject({ status: 'strong', solved: 3, total: 5 })
  })
  it('suggests practice when a student is stuck, and stops once they solve it', async () => {
    await submit(ALI, 'C084', 'wrong_answer', 2)
    expect((await topics(ALI))['recursion-arrays']!.status).toBe('learning')
    await submit(ALI, 'C084', 'wrong_answer')
    expect((await topics(ALI))['recursion-arrays']).toMatchObject({ status: 'practice', common_problem: 'wrong_answer' })
    await submit(ALI, 'C084', 'accepted')
    expect((await topics(ALI))['recursion-arrays']).toMatchObject({ status: 'learning', common_problem: null })
  })
  it('blames trouble on the main topic only, but lets a solve count for related topics', async () => {
    await submit(ALI, 'C080', 'compile_error', 3) // recursion, which also uses functions
    expect((await topics(ALI))['recursion']).toMatchObject({ status: 'practice', common_problem: 'compile_error' })
    expect((await topics(ALI))['functions']).toMatchObject({ status: 'new', common_problem: null })
    await submit(SARA, 'C067', 'accepted') // the only scope problem
    await submit(SARA, 'C073', 'accepted') // arrays and functions, which also uses scope
    expect((await topics(SARA))['scope']!.status).toBe('strong')
  })
  it('names a failure only when it keeps coming back', async () => {
    await submit(ALI, 'C090', 'compile_error', 2)
    await submit(ALI, 'C090', 'runtime_error', 1)
    expect((await topics(ALI))['dynamic-memory']!.common_problem).toBeNull()
    await submit(ALI, 'C090', 'compile_error')
    expect((await topics(ALI))['dynamic-memory']!.common_problem).toBe('compile_error')
  })
  it('measures a topic without its own problems by the ones that use it', async () => {
    expect((await topics(ALI))['algorithms']!.total).toBeGreaterThan(2)
  })
})

describe('AI credentials', () => {
  const table = 'public.ai_provider_credentials'
  beforeEach(() =>
    db.exec(`truncate ${table};
      insert into ${table} (user_id, provider, ciphertext, nonce, key_version, key_hint)
      values ('${ALI}', 'openai', 'CIPHER', 'NONCE', 1, 'abcd'), ('${SARA}', 'gemini', 'CIPHER2', 'NONCE2', 1, 'wxyz')`),
  )
  it.each([
    `select * from ${table}`,
    `update ${table} set ciphertext = 'x'`,
    `delete from ${table}`,
    `insert into ${table} values ('${ALI}', 'openai', 'a', 'b', 1, 'abcd')`,
  ])('denies the browser: %s', async (sql) => {
    await expect(as('authenticated', ALI, sql)).rejects.toThrow(/permission denied/)
  })
  it('shows a student safe facts about their own key only', async () => {
    const rows = await as('authenticated', ALI, 'select * from public.my_ai_key()')
    expect(rows).toMatchObject([{ provider: 'openai', key_hint: 'abcd' }])
    expect(Object.keys(rows[0] as object).sort()).toEqual(['key_hint', 'provider', 'updated_at'])
    await expect(as('anon', null, 'select * from public.my_ai_key()')).rejects.toThrow(/permission denied/)
  })
  it('deletes the stored key completely, and only the caller\'s own', async () => {
    await as('authenticated', ALI, 'select public.delete_my_ai_key()')
    expect((await db.query(`select ciphertext from ${table}`)).rows).toEqual([{ ciphertext: 'CIPHER2' }])
  })
})

describe('question bank', () => {
  it('has exactly 100 practice problems and 3 challenges, all published', async () => {
    const ids = (await as<{ id: string }>('authenticated', ALI, 'select id from public.problems order by position')).map((r) => r.id)
    const expected = Array.from({ length: 100 }, (_, i) => `C${String(i + 1).padStart(3, '0')}`)
    expect(ids).toEqual([...expected, 'B001', 'B002', 'B003'])
  })
})

it('protects every public table with row-level security', async () => {
  const { rows } = await db.query(
    `select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`,
  )
  expect(rows).toEqual([])
})
