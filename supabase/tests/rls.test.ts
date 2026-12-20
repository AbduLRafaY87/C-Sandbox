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
      insert into public.problem_keys (problem_id, editorial, trace_answer) values ('C003', 'E', 'SECRET');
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

it('protects every public table with row-level security', async () => {
  const { rows } = await db.query(
    `select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`,
  )
  expect(rows).toEqual([])
})
