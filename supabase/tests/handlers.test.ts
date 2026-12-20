// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { gradeTrace, normalizeOutput } from '../functions/_shared/grading.ts'
import { type AnswerKey, createRunHandler, createSubmitHandler, type Dependencies, MAX_SOURCE, type Problem } from '../functions/_shared/handlers.ts'
import { type Job, type JobResult, RunnerError } from '../functions/_shared/runner.ts'

const result = (over: Partial<JobResult> = {}): JobResult => ({ outcome: 'ok', stdout: '', stderr: '', compilerOutput: '', exitCode: 0, signal: null, timeMs: 5, ...over })
const key: AnswerKey = {
  harness: null, traceAnswer: null, editorial: 'EDITORIAL',
  tests: [{ stdin: 'HIDDEN_IN_1', expected: 'HIDDEN_OUT_1\n', part: null }, { stdin: 'HIDDEN_IN_2', expected: 'HIDDEN_OUT_2\n', part: null }],
}
const program: Problem = { id: 'C003', mode: 'program', language: 'c', rubric: [] }
const SAVED = { saved: true, xpAwarded: 0, firstSolve: false, attempts: 1 }

function setup(run: (job: Job) => JobResult, over: Partial<Dependencies> = {}) {
  const jobs: Job[] = []
  const deps: Dependencies = {
    authenticate: () => Promise.resolve('user-1'),
    allow: vi.fn(() => Promise.resolve(true)),
    findProblem: () => Promise.resolve(program),
    findKey: () => Promise.resolve(key),
    runner: { run: (batch) => { jobs.push(...batch); return Promise.resolve(batch.map(run)) } },
    record: vi.fn(() => Promise.resolve({ xpAwarded: 0, firstSolve: false, attempts: 1 })),
    clientIp: () => Promise.resolve('ip'),
    log: vi.fn(),
    ...over,
  }
  const post = (create: typeof createRunHandler) => async (body: unknown) => {
    const response = await create(deps)(new Request('http://x', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) }))
    const text = await response.text()
    return { status: response.status, text, body: JSON.parse(text) as Record<string, unknown> }
  }
  return { jobs, deps, run: post(createRunHandler), submit: post(createSubmitHandler) }
}
const solve = (job: Job) => result({ stdout: job.stdin.replace('IN', 'OUT') + '\n' })

describe('submit', () => {
  it('accepts a correct solution and only then shows the editorial', async () => {
    const { submit } = setup(solve)
    expect((await submit({ problemId: 'C003', source: 'x' })).body).toEqual({ verdict: 'accepted', passed: 2, total: 2, unit: 'tests', editorial: 'EDITORIAL', ...SAVED })
  })

  it.each([
    ['wrong output', () => result({ stdout: 'HIDDEN_IN_1', stderr: 'HIDDEN_IN_1' }), 'wrong_answer'],
    ['a crash', () => result({ outcome: 'runtime_error', stdout: 'HIDDEN_IN_1', stderr: 'HIDDEN_IN_1' }), 'runtime_error'],
    ['a timeout', () => result({ outcome: 'time_limit', stdout: 'HIDDEN_IN_1' }), 'time_limit'],
  ])('reveals nothing about hidden tests after %s', async (_, run, verdict) => {
    const reply = await setup(run).submit({ problemId: 'C003', source: 'x' })
    expect(reply.body).toEqual({ verdict, passed: 0, total: 2, unit: 'tests', ...SAVED })
    expect(reply.text).not.toMatch(/HIDDEN|EDITORIAL/)
  })

  it('takes compiler messages from a compile that had no test data', async () => {
    const { submit, jobs } = setup((job) => result({ outcome: 'compile_error', compilerOutput: `error near "${job.stdin}"` }))
    const reply = await submit({ problemId: 'C003', source: '#include "/dev/stdin"' })
    expect(reply.body).toMatchObject({ verdict: 'compile_error', compilerOutput: 'error near ""' })
    expect(reply.text).not.toContain('HIDDEN')
    expect(jobs.at(-1)!.stdin).toBe('')
  })

  it('counts partial progress', async () => {
    const { submit } = setup((job) => (job.stdin.endsWith('1') ? solve(job) : result({ stdout: 'no' })))
    expect((await submit({ problemId: 'C003', source: 'x' })).body).toMatchObject({ verdict: 'wrong_answer', passed: 1, total: 2 })
  })

  it('records the verified grade for the signed-in user, not anything the browser claims', async () => {
    const { submit, deps } = setup(solve)
    await submit({ problemId: 'C003', source: 'x', verdict: 'accepted', xpAwarded: 9999, userId: 'someone-else' })
    expect(deps.record).toHaveBeenCalledExactlyOnceWith('user-1', 'C003', { verdict: 'accepted', passed: 2, total: 2, unit: 'tests' })
  })

  it('still shows the grade when saving fails, and says it was not saved', async () => {
    const reply = await setup(solve, { record: () => Promise.reject(new Error('db password')) }).submit({ problemId: 'C003', source: 'x' })
    expect(reply.body).toMatchObject({ verdict: 'accepted', saved: false })
    expect(reply.text).not.toContain('db password')
  })

  it('reports a challenge by rubric part without naming its tests', async () => {
    const rubric = [{ title: 'Basics', points: 100 }, { title: 'Ties', points: 200 }]
    const tests = [1, 1, 2].map((part, i) => ({ stdin: `HIDDEN_IN_${i}`, expected: i === 1 ? 'x' : `HIDDEN_OUT_${i}`, part }))
    const over = { findProblem: () => Promise.resolve({ ...program, id: 'B001', rubric }), findKey: () => Promise.resolve({ ...key, tests }) }
    const reply = await setup(solve, over).submit({ problemId: 'B001', source: 'x' })
    expect(reply.body).toMatchObject({
      verdict: 'wrong_answer', passed: 2, total: 3,
      parts: [{ title: 'Basics', points: 100, passed: 1, total: 2 }, { title: 'Ties', points: 200, passed: 1, total: 1 }],
    })
    expect(reply.text).not.toContain('HIDDEN')
  })

  it('never reports success when the provider fails', async () => {
    const failing = { run: () => Promise.reject(new RunnerError('unavailable', 'secret host')) }
    const { submit, deps } = setup(solve, { runner: failing })
    const reply = await submit({ problemId: 'C003', source: 'x' })
    expect(deps.record).not.toHaveBeenCalled()
    expect(reply).toMatchObject({ status: 503, body: { error: 'runner_unavailable' } })
    expect(reply.text).not.toContain('secret host')
  })

  it('says so when no provider is configured', async () => {
    expect(await setup(solve, { runner: null }).submit({ problemId: 'C003', source: 'x' })).toMatchObject({ status: 503, body: { error: 'runner_not_configured' } })
  })

  it('refuses to grade a problem whose answer key is missing', async () => {
    expect((await setup(solve, { findKey: () => Promise.resolve(null) }).submit({ problemId: 'C003', source: 'x' })).body).toEqual({ error: 'problem_not_ready' })
  })

  it('grades a trace answer without running any code', async () => {
    const over = { findProblem: () => Promise.resolve({ ...program, mode: 'trace' as const }), findKey: () => Promise.resolve({ ...key, traceAnswer: '3\n3.40\n', tests: [] }) }
    const { submit, jobs } = setup(solve, over)
    expect((await submit({ problemId: 'C010', source: '3\n3.4' })).body).toEqual({ verdict: 'wrong_answer', passed: 1, total: 2, unit: 'lines', ...SAVED })
    expect((await submit({ problemId: 'C010', source: '3 \r\n3.40\r\n\r\n' })).body).toMatchObject({ verdict: 'accepted' })
    expect(jobs).toEqual([])
  })
})

describe('run', () => {
  it('returns the program output for the student input and no hidden data', async () => {
    const { run, jobs } = setup((job) => result({ stdout: `echo ${job.stdin}`, exitCode: 2 }))
    const reply = await run({ problemId: 'C003', source: 'x', stdin: 'mine' })
    expect(reply.body).toMatchObject({ outcome: 'ok', stdout: 'echo mine', exitCode: 2 })
    expect(jobs).toEqual([{ language: 'c', source: 'x', stdin: 'mine' }])
  })
  it('wraps function answers in the harness literally', async () => {
    const over = { findProblem: () => Promise.resolve({ ...program, mode: 'function' as const }), findKey: () => Promise.resolve({ ...key, harness: 'A {{STUDENT_CODE}} B' }) }
    const { run, jobs } = setup(() => result(), over)
    await run({ problemId: 'C058', source: "$& $' code" })
    expect(jobs[0]!.source).toBe("A $& $' code B")
  })
  it('refuses to run a trace program, which would print the answer', async () => {
    const { run } = setup(solve, { findProblem: () => Promise.resolve({ ...program, mode: 'trace' as const }) })
    expect((await run({ problemId: 'C010', source: 'x' })).body).toEqual({ error: 'not_runnable' })
  })
  it('clips huge output', async () => {
    const reply = await setup(() => result({ stdout: 'a'.repeat(100_000) })).run({ language: 'c', source: 'x' })
    expect(reply.body).toMatchObject({ clipped: true })
    expect((reply.body.stdout as string).length).toBe(16 * 1024)
  })
})

describe('request checks', () => {
  it.each([
    ['not JSON', '{', 400], ['an array', [], 400], ['no code', { language: 'c', source: ' ' }, 400],
    ['another language', { language: 'python', source: 'x' }, 400], ['a bad id', { problemId: "C1' or 1=1", source: 'x' }, 400],
    ['code of the wrong type', { language: 'c', source: 5 }, 400], ['too much code', { language: 'c', source: 'é'.repeat(MAX_SOURCE / 2 + 1) }, 413],
  ])('rejects %s before running anything', async (_, body, status) => {
    const { run, jobs } = setup(solve)
    expect((await run(body)).status).toBe(status)
    expect(jobs).toEqual([])
  })
  it('requires a signed-in user', async () => {
    const { run, submit, jobs } = setup(solve, { authenticate: () => Promise.resolve(null) })
    expect((await run({ language: 'c', source: 'x' })).status).toBe(401)
    expect((await submit({ problemId: 'C003', source: 'x' })).status).toBe(401)
    expect(jobs).toEqual([])
  })
  it('applies limits per user and per address', async () => {
    const { run, deps } = setup(solve)
    await run({ language: 'c', source: 'x' })
    expect(deps.allow).toHaveBeenCalledWith('run:user:user-1', 20, 60)
    expect(deps.allow).toHaveBeenCalledWith('run:ip:ip', 800, 60)
    const limited = setup(solve, { allow: () => Promise.resolve(false) })
    expect((await limited.run({ language: 'c', source: 'x' })).status).toBe(429)
    expect(limited.jobs).toEqual([])
  })
  it('hides unpublished problems', async () => {
    expect((await setup(solve, { findProblem: () => Promise.resolve(null) }).submit({ problemId: 'C003', source: 'x' })).status).toBe(404)
  })
})

describe('output comparison', () => {
  it('forgives trailing spaces and final blank lines, and nothing else', () => {
    expect(normalizeOutput('a \r\nb\n\n')).toBe(normalizeOutput('a\nb'))
    expect(normalizeOutput(' a')).not.toBe(normalizeOutput('a'))
    expect(normalizeOutput('a\n\nb')).not.toBe(normalizeOutput('a\nb'))
  })
  it('does not accept extra lines in a trace answer', () => {
    expect(gradeTrace('1\n2\n3', '1\n2')).toMatchObject({ verdict: 'wrong_answer', passed: 2, total: 2 })
  })
})
