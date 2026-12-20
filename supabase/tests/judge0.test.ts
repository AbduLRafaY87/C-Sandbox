// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { createJudge0Runner, mapOutcome } from '../functions/_shared/judge0.ts'
import { type Job, RunnerError } from '../functions/_shared/runner.ts'

const b64 = (s: string) => Buffer.from(s).toString('base64')
const done = (token: string, over: object = {}) => ({
  token, status: { id: 3, description: 'Accepted' }, stdout: b64('hi\n'), stderr: null, compile_output: null,
  exit_code: 0, exit_signal: null, time: '0.012', ...over,
})
const job: Job = { language: 'c', source: 'int main(){}', stdin: 'é 1\n' }
const LANGUAGES = [
  { id: 48, name: 'C (GCC 7.4.0)' }, { id: 50, name: 'C (GCC 9.2.0)' }, { id: 103, name: 'C (GCC 14.1.0)' },
  { id: 54, name: 'C++ (GCC 9.2.0)' }, { id: 105, name: 'C++ (GCC 14.1.0)' }, { id: 110, name: 'C (Clang 19.1.7)' },
]

/** A scripted Judge0: each handler answers one request, and the last one repeats. */
function setup(replies: (() => Response | Promise<Response>)[], options = {}) {
  const calls: { url: string; init: RequestInit }[] = []
  let clock = 0
  const runner = createJudge0Runner({
    url: 'https://judge.test/',
    languageIds: { c: 1, cpp: 2 },
    fetch: vi.fn((url: string | URL | Request, init?: RequestInit) => {
      calls.push({ url: url instanceof Request ? url.url : url.toString(), init: init ?? {} })
      return Promise.resolve(replies[Math.min(calls.length, replies.length) - 1]!())
    }),
    sleep: (ms) => { clock += ms; return Promise.resolve() },
    now: () => clock,
    ...options,
  })
  return { runner, calls, body: (i: number) => JSON.parse(calls[i]!.init.body as string) as { submissions: Record<string, unknown>[] } }
}
const ok = (body: unknown, status = 200) => () => Response.json(body, { status })
const kindOf = (promise: Promise<unknown>) => promise.then(() => 'resolved', (e: unknown) => (e instanceof RunnerError ? e.kind : 'other'))

describe('Judge0 adapter', () => {
  it('sends isolated, offline, limited jobs and never an expected output', async () => {
    const { runner, body } = setup([ok([{ token: 'a' }], 201), ok({ submissions: [done('a')] })])
    await runner.run([job])
    const sent = body(0).submissions[0]!
    expect(sent).toMatchObject({ language_id: 1, stdin: b64('é 1\n'), enable_network: false, compiler_options: '-std=c17 -Wall -Wextra -lm' })
    for (const limit of ['cpu_time_limit', 'wall_time_limit', 'memory_limit', 'max_processes_and_or_threads', 'max_file_size']) expect(sent[limit]).toBeGreaterThan(0)
    expect(sent).not.toHaveProperty('expected_output')
  })

  it('polls until every job is finished and keeps the order', async () => {
    const pending = done('a', { status: { id: 2, description: 'Processing' } })
    const { runner, calls } = setup([
      ok([{ token: 'a' }, { token: 'b' }], 201),
      ok({ submissions: [pending, done('b')] }),
      ok({ submissions: [done('b', { stdout: b64('second') }), done('a', { stdout: b64('first') })] }),
    ])
    expect((await runner.run([job, job])).map((r) => r.stdout)).toEqual(['first', 'second'])
    expect(calls).toHaveLength(3)
  })

  it('survives output that is not valid text', async () => {
    const { runner } = setup([ok([{ token: 'a' }]), ok({ submissions: [done('a', { stdout: Buffer.from([0x41, 0xff]).toString('base64') })] })])
    expect((await runner.run([job]))[0]!.stdout).toBe('A\uFFFD')
  })

  it('finds the newest GCC compilers when no ids are configured', async () => {
    const { runner, body } = setup([ok(LANGUAGES), ok([{ token: 'a' }, { token: 'b' }]), ok({ submissions: [done('a'), done('b')] })], { languageIds: {} })
    await runner.run([job, { ...job, language: 'cpp' }])
    expect(body(1).submissions.map((s) => s.language_id)).toEqual([103, 105])
  })

  it('sends the key only in the configured header', async () => {
    const { runner, calls } = setup([ok([{ token: 'a' }]), ok({ submissions: [done('a')] })], { apiKey: 'k3y', authHeader: 'X-RapidAPI-Key' })
    await runner.run([job])
    for (const { url, init } of calls) {
      expect(url).not.toContain('k3y')
      expect(init.headers).toMatchObject({ 'X-RapidAPI-Key': 'k3y', 'X-RapidAPI-Host': 'judge.test' })
    }
  })

  it.each([
    ['unavailable', () => Promise.reject(new TypeError('network'))],
    ['unavailable', ok({}, 500)],
    ['unavailable', () => new Response('<html>')],
    ['busy', ok({}, 429)],
    ['busy', ok({ error: 'queue is full' }, 503)],
    ['misconfigured', ok({}, 401)],
    ['misconfigured', ok({ error: 'Invalid or inactive API key' }, 404)],
    ['misconfigured', ok([{ language_id: ["doesn't exist"] }], 201)],
  ])('reports %s instead of inventing a result', async (kind, reply) => {
    expect(await kindOf(setup([reply]).runner.run([job]))).toBe(kind)
  })

  it('gives up when a job never finishes', async () => {
    const pending = done('a', { status: { id: 1, description: 'In Queue' } })
    expect(await kindOf(setup([ok([{ token: 'a' }]), ok({ submissions: [pending] })]).runner.run([job]))).toBe('timeout')
  })
})

describe('OnlineCompiler.io, through its Judge0-compatible API', () => {
  const service = { url: 'https://api.onlinecompiler.io/api/judge0', apiKey: 'k3y' }
  /** Its documented reply has no exit code. */
  const reply = (over: object) => ({ token: 'a', status: { id: 3, description: 'Accepted' }, stdout: null, stderr: null, compile_output: null, time: '0.02', ...over })
  const run = async (over: object) => (await setup([ok([{ token: 'a' }], 201), ok({ submissions: [reply(over)] })], service).runner.run([job]))[0]!

  it('leaves out what the service refuses, and asks for warnings inside the source', async () => {
    const { runner, body, calls } = setup([ok([{ token: 'a' }], 201), ok({ submissions: [reply({})] })], service)
    await runner.run([job])
    const sent = body(0).submissions[0]!
    expect(sent).not.toHaveProperty('compiler_options')
    expect(sent).not.toHaveProperty('enable_network')
    expect(sent.cpu_time_limit).toBe(2)
    const source = Buffer.from(sent.source_code as string, 'base64').toString()
    expect(source).toMatch(/-Wall[^]*-Wextra[^]*#line 1 "main\.c"\nint main\(\)\{\}$/)
    expect(calls[0]!.init.headers).toMatchObject({ 'X-Auth-Token': 'k3y' })
  })

  it('separates warnings from the output of the program', async () => {
    // Captured from the real service on 20 December 2026, followed by a line from the program.
    const warnings = "main.c: In function 'main':\nmain.c:4:9: warning: suggest parentheses around assignment used as truth value [-Wparentheses]\n"
    expect(await run({ stdout: b64('5'), stderr: b64(`${warnings}mine\n`) })).toMatchObject({ outcome: 'ok', stdout: '5', stderr: 'mine\n', compilerOutput: warnings })
    expect(await run({ stderr: b64('  mine\nmain.c: mine too') })).toMatchObject({ stderr: '  mine\nmain.c: mine too', compilerOutput: '' })
  })

  it.each([
    [5, 'time_limit', null], [6, 'compile_error', null], [7, 'runtime_error', 11], [8, 'output_limit', 25],
    [9, 'runtime_error', 8], [10, 'runtime_error', 6], [11, 'runtime_error', null], [12, 'memory_limit', null],
  ])('understands status %i without an exit code', async (id, outcome, signal) =>
    expect(await run({ status: { id, description: '' } })).toMatchObject({ outcome, signal, exitCode: null }))

  const full = (seconds: string) => () => Response.json({ error: 'limit' }, { status: 429, headers: { 'Retry-After': seconds } })
  it('waits briefly when the service is full, and then continues', async () => {
    const { runner, calls } = setup([full('3'), ok([{ token: 'a' }], 201), ok({ submissions: [reply({ stdout: b64('hi') })] })], service)
    expect((await runner.run([job]))[0]!.stdout).toBe('hi')
    expect(calls).toHaveLength(3)
  })
  it('does not keep a student waiting for a long or endless queue', async () => {
    expect(await kindOf(setup([full('60')], service).runner.run([job]))).toBe('busy')
    expect(await kindOf(setup([full('5')], service).runner.run([job]))).toBe('busy')
  })
})

describe('mapOutcome', () => {
  const map = (id: number, exit_code: number | null = null, exit_signal: number | null = null) =>
    mapOutcome({ status: { id, description: '' }, exit_code, exit_signal })
  it.each([[3, 'ok'], [5, 'time_limit'], [6, 'compile_error'], [7, 'runtime_error'], [8, 'output_limit'], [9, 'runtime_error']])(
    'maps status %i to %s', (id, outcome) => expect(map(id)).toBe(outcome))
  // Exit codes seen from a live Judge0 1.14, which reports crashes as status 11 with 128 + signal.
  it.each([[3, 'runtime_error'], [136, 'runtime_error'], [137, 'memory_limit'], [139, 'runtime_error'], [153, 'output_limit']])(
    'maps exit code %i to %s', (code, outcome) => expect(map(11, code)).toBe(outcome))
  it('treats Judge0 faults as provider errors, not as student mistakes', () => {
    expect(() => map(13)).toThrow(RunnerError)
    expect(() => map(14)).toThrow(RunnerError)
  })
  it('removes the runner script from crash messages', async () => {
    const crash = done('a', { status: { id: 11, description: 'NZEC' }, exit_code: 139, stderr: b64('mine\nrun.sh: line 1:     3 Segmentation fault      (core dumped) ./a.out\n') })
    const { runner } = setup([ok([{ token: 'a' }]), ok({ submissions: [crash] })])
    expect((await runner.run([job]))[0]).toMatchObject({ outcome: 'runtime_error', signal: 11, stderr: 'mine\n' })
  })
})
