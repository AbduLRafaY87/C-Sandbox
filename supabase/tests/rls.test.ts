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

it('protects every public table with row-level security', async () => {
  const { rows } = await db.query(
    `select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`,
  )
  expect(rows).toEqual([])
})
