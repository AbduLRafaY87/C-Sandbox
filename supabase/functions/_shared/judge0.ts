import { COMPILER_FLAGS, splitWarnings, withWarnings } from './compiler.ts'
import { type CodeRunner, type JobResult, type Language, type Outcome, RunnerError } from './runner.ts'

export interface Judge0Options {
  url: string
  /** Optional: self-hosted instances may not require one. */
  apiKey?: string
  /** "X-Auth-Token" by default; "X-RapidAPI-Key" for RapidAPI. */
  authHeader?: string
  /** Skips language discovery when both are known. */
  languageIds?: Partial<Record<Language, number>>
  /**
   * OnlineCompiler.io speaks Judge0's API, but compiles with its own fixed command and refuses compiler options and the
   * network switch (its sandbox never has a network). Recognised from its address unless set here.
   */
  fixedCompiler?: boolean
  fetch?: typeof fetch
  sleep?: (ms: number) => Promise<void>
  now?: () => number
}

const LIMITS = {
  cpu_time_limit: 2,
  cpu_extra_time: 0.5,
  wall_time_limit: 6,
  memory_limit: 128_000, // KB
  stack_limit: 64_000, // KB: deep recursion must overflow, not exhaust the machine
  max_processes_and_or_threads: 30,
  max_file_size: 1024, // KB of output
}
const DEADLINE_MS = 25_000
const REQUEST_TIMEOUT_MS = 10_000
const FIELDS = 'token,status,stdout,stderr,compile_output,exit_code,exit_signal,time'
/** A provider may say how long to wait when it is full. Longer than this, the student is asked to try again. */
const LONGEST_WAIT_S = 8
const SIGKILL = 9
const SIGXFSZ = 25 // wrote more than max_file_size

interface Submission {
  token: string
  status: { id: number; description: string }
  stdout?: string | null
  stderr?: string | null
  compile_output?: string | null
  /** Compatible services may leave these two out; the status id then says what happened. */
  exit_code?: number | null
  exit_signal?: number | null
  time?: string | null
}

const encode = (value: string) => {
  let binary = ''
  for (const byte of new TextEncoder().encode(value)) binary += String.fromCharCode(byte)
  return btoa(binary)
}
// Programs can print any bytes. Invalid UTF-8 becomes a replacement character instead of an error.
const decode = (value?: string | null) =>
  !value ? '' : new TextDecoder().decode(Uint8Array.from(atob(value.replace(/\s/g, '')), (c) => c.charCodeAt(0)))

const STATUS_SIGNAL: Record<number, number> = { 7: 11, 8: SIGXFSZ, 9: 8, 10: 6 }

/**
 * The signal that ended the program, if one did. Judge0 runs programs through a shell, which reports a
 * signal as exit code 128 + n, so exit_signal alone is usually empty.
 */
export const signalOf = (s: Pick<Submission, 'status' | 'exit_code' | 'exit_signal'>): number | null =>
  s.exit_signal ?? (s.exit_code && s.exit_code > 128 && s.exit_code < 160 ? s.exit_code - 128 : (STATUS_SIGNAL[s.status.id] ?? null))

/** Judge0 status ids: 1-2 pending, 3 accepted, 4 wrong answer, 5 time limit, 6 compile error, 7-12 runtime, 13-14 its own faults. */
export function mapOutcome(s: Pick<Submission, 'status' | 'exit_code' | 'exit_signal'>): Outcome {
  const { id, description } = s.status
  if (id === 3 || id === 4) return 'ok' // 4 needs an expected output, which we never send.
  if (id === 5) return 'time_limit'
  if (id === 6) return 'compile_error'
  if (id < 7 || id > 12) throw new RunnerError('unavailable', `Judge0 status ${id}: ${description}`)
  const signal = signalOf(s)
  if (id === 8 || signal === SIGXFSZ) return 'output_limit'
  // Time limits have their own status, so a forced kill here is the sandbox enforcing memory.
  return signal === SIGKILL ? 'memory_limit' : 'runtime_error'
}

export function createJudge0Runner(options: Judge0Options): CodeRunner {
  const base = options.url.replace(/\/+$/, '')
  const fixedCompiler = options.fixedCompiler ?? /(^|\.)onlinecompiler\.io$/.test(new URL(base).hostname)
  const request = options.fetch ?? fetch
  const sleep = options.sleep ?? ((ms: number) => new Promise((resolve) => setTimeout(resolve, ms)))
  const now = options.now ?? Date.now
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (options.apiKey) {
    const name = options.authHeader ?? 'X-Auth-Token'
    headers[name] = options.apiKey
    if (name.toLowerCase() === 'x-rapidapi-key') headers['X-RapidAPI-Host'] = new URL(base).host
  }

  async function call(path: string, init: RequestInit = {}, deadline = 0): Promise<unknown> {
    let response: Response
    try {
      response = await request(`${base}${path}`, { ...init, headers, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
    } catch {
      throw new RunnerError('unavailable', 'Judge0 could not be reached')
    }
    const wait = Number(response.headers.get('retry-after'))
    if (response.status === 429 && wait > 0 && wait <= LONGEST_WAIT_S && now() + wait * 1000 < deadline) {
      await sleep(wait * 1000)
      return call(path, init, deadline)
    }
    const body: unknown = await response.json().catch(() => null)
    if (response.ok && body !== null) return body
    const detail = JSON.stringify(body)?.slice(0, 200) ?? ''
    // OnlineCompiler.io answers an unknown key with 404.
    if (response.status === 401 || response.status === 403 || /invalid or inactive api key/i.test(detail))
      throw new RunnerError('misconfigured', `Judge0 refused the credentials (${response.status})`)
    if (response.status === 429 || detail.includes('queue is full')) throw new RunnerError('busy', 'Judge0 is busy')
    if (response.status === 400 || response.status === 422)
      throw new RunnerError('misconfigured', `Judge0 rejected the request (${response.status}): ${detail}`)
    throw new RunnerError('unavailable', `Judge0 responded with ${response.status}`)
  }

  let languages: Promise<Record<Language, number>> | null = null
  function languageIds() {
    const { c, cpp } = options.languageIds ?? {}
    if (c && cpp) return Promise.resolve({ c, cpp })
    languages ??= call('/languages').then((body) => {
      const found = { c: c ?? newestGcc(body, 'C (GCC'), cpp: cpp ?? newestGcc(body, 'C++ (GCC') }
      if (!found.c || !found.cpp) throw new RunnerError('misconfigured', 'Judge0 offers no GCC 8+ compiler for C and C++')
      return { c: found.c, cpp: found.cpp }
    })
    // Do not cache a failure.
    languages.catch(() => (languages = null))
    return languages
  }

  return {
    async run(jobs) {
      const deadline = now() + DEADLINE_MS
      const ids = await languageIds()
      const created = await call('/submissions/batch?base64_encoded=true', {
        method: 'POST',
        body: JSON.stringify({
          submissions: jobs.map((job) => ({
            language_id: ids[job.language],
            source_code: encode(fixedCompiler ? withWarnings(job) : job.source),
            stdin: encode(job.stdin),
            ...LIMITS,
            ...(!fixedCompiler && { compiler_options: COMPILER_FLAGS[job.language], enable_network: false }),
          })),
        }),
      }, deadline)
      const tokens = Array.isArray(created) ? created.map((item: { token?: unknown }) => item.token) : []
      if (tokens.length !== jobs.length || !tokens.every((t) => typeof t === 'string'))
        throw new RunnerError('misconfigured', `Judge0 rejected a submission: ${JSON.stringify(created).slice(0, 200)}`)

      const query = `/submissions/batch?base64_encoded=true&fields=${FIELDS}&tokens=${tokens.join(',')}`
      for (let delay = 400; ; delay = Math.min(delay * 1.5, 1500)) {
        await sleep(delay)
        const body = (await call(query, {}, deadline)) as { submissions?: Submission[] }
        const submissions = body.submissions
        if (submissions?.length !== jobs.length || !submissions.every((s) => s?.status))
          throw new RunnerError('unavailable', 'Judge0 returned an unexpected response')
        if (submissions.every((s) => s.status.id > 2)) {
          const byToken = new Map(submissions.map((s) => [s.token, s]))
          return tokens.map((token) => toResult(byToken.get(token), fixedCompiler))
        }
        if (now() >= deadline) throw new RunnerError('timeout', 'Judge0 did not finish in time')
      }
    },
  }
}

const milliseconds = (time?: string | null) => (time ? Math.round(Number(time) * 1000) : null)

function newestGcc(body: unknown, prefix: string): number | undefined {
  if (!Array.isArray(body)) return undefined
  return (body as { id: number; name: string }[])
    .filter((l) => l.name.startsWith(prefix))
    .map((l) => ({ id: l.id, major: Number(/GCC (\d+)/.exec(l.name)?.[1] ?? 0) }))
    .filter((l) => l.major >= 8) // -std=c17 needs GCC 8
    .sort((a, b) => b.major - a.major)[0]?.id
}

function toResult(s: Submission | undefined, fixedCompiler: boolean): JobResult {
  if (!s) throw new RunnerError('unavailable', 'Judge0 lost a submission')
  if (fixedCompiler) {
    // Its documentation: going over the memory limit is reported as status 12, and warnings arrive in stderr.
    const { warnings, rest } = splitWarnings(decode(s.stderr))
    return {
      outcome: s.status.id === 12 ? 'memory_limit' : mapOutcome(s),
      stdout: decode(s.stdout),
      stderr: rest,
      compilerOutput: decode(s.compile_output) || warnings,
      exitCode: s.exit_code ?? null,
      signal: signalOf(s),
      timeMs: milliseconds(s.time),
    }
  }
  return {
    outcome: mapOutcome(s),
    stdout: decode(s.stdout),
    // The shell adds its own line about a crash, e.g. "run.sh: line 1: 3 Segmentation fault ...".
    stderr: decode(s.stderr).replace(/^run\.sh: line \d+:.*\n?/gm, ''),
    compilerOutput: decode(s.compile_output),
    exitCode: s.exit_code ?? null,
    signal: signalOf(s),
    timeMs: milliseconds(s.time),
  }
}
