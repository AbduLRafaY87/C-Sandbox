import { assemble, type Grade, gradeTests, gradeTrace, type HiddenTest, type RubricPart } from './grading.ts'
import { type CodeRunner, type JobResult, type Language, RunnerError, type RunnerErrorKind } from './runner.ts'

/** Request handling with every outside dependency passed in, so it can be tested without a network or database. */
export interface Problem {
  id: string
  mode: 'program' | 'function' | 'bugfix' | 'trace'
  language: Language
  rubric: RubricPart[]
}
export interface AnswerKey {
  harness: string | null
  traceAnswer: string | null
  editorial: string
  tests: HiddenTest[]
}
/** What saving a submission changed. */
export interface Reward {
  xpAwarded: number
  firstSolve: boolean
  attempts: number
}
export interface Dependencies {
  /** Returns the caller's user id, or null when the token is missing or invalid. */
  authenticate: (request: Request) => Promise<string | null>
  /** Counts one use and returns false once the limit is passed. */
  allow: (key: string, limit: number, windowSeconds: number) => Promise<boolean>
  findProblem: (id: string) => Promise<Problem | null>
  findKey: (id: string) => Promise<AnswerKey | null>
  /** Saves the result, and awards XP for a first solve, in one transaction. */
  record: (userId: string, problemId: string, grade: Grade) => Promise<Reward>
  /** Null until a provider is configured. */
  runner: CodeRunner | null
  clientIp: (request: Request) => Promise<string | null>
  log: (message: string) => void
}

export const MAX_SOURCE = 32 * 1024
export const MAX_STDIN = 8 * 1024
const MAX_BODY = 128 * 1024
const MAX_OUTPUT = 16 * 1024
const PROBLEM_ID = /^[CB]\d{3}$/

// Any origin may call: requests are authorised by a bearer token, never by cookies.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })

class HttpError extends Error {
  readonly status: number
  readonly code: string
  constructor(status: number, code: string) {
    super(code)
    this.status = status
    this.code = code
  }
}

const RUNNER_STATUS: Record<RunnerErrorKind, [number, string]> = {
  unavailable: [503, 'runner_unavailable'],
  misconfigured: [503, 'runner_unavailable'],
  busy: [503, 'runner_busy'],
  timeout: [504, 'runner_timeout'],
}

function handler(deps: Dependencies, work: (body: Record<string, unknown>, request: Request) => Promise<unknown>) {
  return async (request: Request): Promise<Response> => {
    if (request.method === 'OPTIONS') return new Response('ok', { headers: CORS })
    try {
      if (request.method !== 'POST') throw new HttpError(405, 'method_not_allowed')
      const raw = await request.text()
      if (raw.length > MAX_BODY) throw new HttpError(413, 'too_large')
      let body: unknown
      try {
        body = JSON.parse(raw)
      } catch {
        throw new HttpError(400, 'invalid_request')
      }
      if (typeof body !== 'object' || body === null || Array.isArray(body)) throw new HttpError(400, 'invalid_request')
      return json(200, await work(body as Record<string, unknown>, request))
    } catch (error) {
      if (error instanceof HttpError) return json(error.status, { error: error.code })
      if (error instanceof RunnerError) {
        deps.log(`runner ${error.kind}: ${error.message}`)
        const [status, code] = RUNNER_STATUS[error.kind]
        return json(status, { error: code })
      }
      deps.log(`unexpected: ${error instanceof Error ? error.message : 'unknown error'}`)
      return json(500, { error: 'server_error' })
    }
  }
}

const bytes = (value: string) => new TextEncoder().encode(value).length
function readText(body: Record<string, unknown>, field: string, max: number, required: boolean): string {
  const value = body[field] ?? ''
  if (typeof value !== 'string' || value.includes('\0')) throw new HttpError(400, 'invalid_request')
  if (bytes(value) > max) throw new HttpError(413, 'too_large')
  if (required && !value.trim()) throw new HttpError(400, 'empty_source')
  return value
}

async function admit(deps: Dependencies, request: Request, action: 'run' | 'submit', perMinute: number): Promise<string> {
  const user = await deps.authenticate(request)
  if (!user) throw new HttpError(401, 'not_signed_in')
  if (!(await deps.allow(`${action}:user:${user}`, perMinute, 60))) throw new HttpError(429, 'rate_limited')
  // A whole lab can share one address, so this only stops one machine cycling through guest accounts.
  const ip = await deps.clientIp(request)
  if (ip && !(await deps.allow(`${action}:ip:${ip}`, perMinute * 40, 60))) throw new HttpError(429, 'rate_limited')
  return user
}

async function getProblem(deps: Dependencies, id: unknown): Promise<Problem> {
  if (typeof id !== 'string' || !PROBLEM_ID.test(id)) throw new HttpError(400, 'invalid_request')
  const problem = await deps.findProblem(id)
  if (!problem) throw new HttpError(404, 'problem_not_found')
  return problem
}

const clip = (text: string) => (text.length > MAX_OUTPUT ? { text: text.slice(0, MAX_OUTPUT), clipped: true } : { text, clipped: false })

function toRunResponse(result: JobResult) {
  const stdout = clip(result.stdout)
  const stderr = clip(result.stderr)
  return {
    outcome: result.outcome,
    stdout: stdout.text,
    stderr: stderr.text,
    compilerOutput: clip(result.compilerOutput).text,
    clipped: stdout.clipped || stderr.clipped,
    exitCode: result.exitCode,
    signal: result.signal,
    timeMs: result.timeMs,
  }
}

/** Run: the student's code with the student's own input. Never touches hidden tests. */
export const createRunHandler = (deps: Dependencies) =>
  handler(deps, async (body, request) => {
    await admit(deps, request, 'run', 20)
    const source = readText(body, 'source', MAX_SOURCE, true)
    const stdin = readText(body, 'stdin', MAX_STDIN, false)

    let language: Language
    let harness: string | null = null
    if (body.problemId !== undefined) {
      const problem = await getProblem(deps, body.problemId)
      // Running a trace program would simply print the answer.
      if (problem.mode === 'trace') throw new HttpError(400, 'not_runnable')
      language = problem.language
      if (problem.mode === 'function') {
        harness = (await deps.findKey(problem.id))?.harness ?? null
        if (!harness) throw new HttpError(503, 'problem_not_ready')
      }
    } else {
      if (body.language !== 'c' && body.language !== 'cpp') throw new HttpError(400, 'invalid_request')
      language = body.language
    }
    if (!deps.runner) throw new HttpError(503, 'runner_not_configured')
    const [result] = await deps.runner.run([{ language, source: assemble(harness, source), stdin }])
    if (!result) throw new RunnerError('unavailable', 'no result')
    return toRunResponse(result)
  })

/** Submit: grades against hidden tests and returns totals only. */
export const createSubmitHandler = (deps: Dependencies) =>
  handler(deps, async (body, request) => {
    const user = await admit(deps, request, 'submit', 10)
    const source = readText(body, 'source', MAX_SOURCE, true)
    const problem = await getProblem(deps, body.problemId)
    const key = await deps.findKey(problem.id)

    let grade: Grade
    let compilerOutput: string | undefined
    if (problem.mode === 'trace') {
      if (!key?.traceAnswer) throw new HttpError(503, 'problem_not_ready')
      grade = gradeTrace(source, key.traceAnswer)
    } else {
      if (!key?.tests.length || (problem.mode === 'function' && !key.harness)) throw new HttpError(503, 'problem_not_ready')
      if (!deps.runner) throw new HttpError(503, 'runner_not_configured')
      const program = assemble(key.harness, source)
      const results = await deps.runner.run(key.tests.map((t) => ({ language: problem.language, source: program, stdin: t.stdin })))
      grade = gradeTests(results, key.tests, problem.rubric)
      if (grade.verdict === 'compile_error') {
        // Code can pull a test's input into a compiler message, for example with #include "/dev/stdin".
        // So the messages shown to the student come from a separate compile that has no test data at all.
        const [clean] = await deps.runner.run([{ language: problem.language, source: program, stdin: '' }])
        compilerOutput = clip(clean?.compilerOutput ?? '').text
      }
    }
    // The grade is already decided, so a saving problem must not hide it. It is reported instead.
    const reward = await deps.record(user, problem.id, grade).catch((error: unknown) => {
      deps.log(`record: ${error instanceof Error ? error.message : 'unknown error'}`)
      return null
    })
    return {
      ...grade,
      ...(compilerOutput !== undefined && { compilerOutput }),
      ...(grade.verdict === 'accepted' && { editorial: key.editorial }),
      ...(reward ? { saved: true, ...reward } : { saved: false }),
    }
  })
