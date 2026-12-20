import { FunctionsHttpError } from '@supabase/supabase-js'
import type { Client } from '@/lib/supabase'
import type { Language } from './problems'

export type Failure = 'compile_error' | 'runtime_error' | 'time_limit' | 'memory_limit' | 'output_limit'

export interface RunResult {
  outcome: 'ok' | Failure
  stdout: string
  stderr: string
  compilerOutput: string
  clipped: boolean
  exitCode: number | null
  signal: number | null
  timeMs: number | null
}
export interface SubmitResult {
  verdict: 'accepted' | 'wrong_answer' | Failure
  passed: number
  total: number
  unit: 'tests' | 'lines'
  compilerOutput?: string
  editorial?: string
  /** Big challenges only: how each part of the rubric went. */
  parts?: { title: string; points: number; passed: number; total: number }[]
  /** False when the result is right but could not be stored. */
  saved: boolean
  xpAwarded?: number
  firstSolve?: boolean
}
export interface Judge {
  run(input: { problemId?: string; language: Language; source: string; stdin: string }): Promise<RunResult>
  submit(input: { problemId: string; source: string }): Promise<SubmitResult>
}

/** An error whose message is written for students. */
export class JudgeError extends Error {}

const MESSAGES: Record<string, string> = {
  not_signed_in: 'Your session has ended. Reload the page, then try again. Your code is saved in this browser.',
  rate_limited: "That's a lot of runs in one minute. Wait a moment, then try again.",
  runner_not_configured: "Running code isn't set up on this site yet, so nothing was checked.",
  runner_busy: 'The code runner is busy. Nothing was checked. Try again in a few seconds.',
  runner_timeout: 'The code runner took too long to answer. Nothing was checked. Please try again.',
  runner_unavailable: 'The code runner is not available right now. Nothing was checked. Please try again soon.',
  empty_source: 'There is nothing to check yet. Write your answer first.',
  too_large: 'Your code or input is too long to send.',
  problem_not_ready: "This problem's tests aren't ready yet.",
}
const FALLBACK = 'Something went wrong on our side. Nothing was checked. Please try again.'

export function createJudge(client: Client): Judge {
  async function call<T>(name: string, body: object): Promise<T> {
    // The library types its error as "any"; narrow it before use.
    const reply: { data: T | null; error: unknown } = await client.functions.invoke<T>(name, { body })
    const { data, error } = reply
    if (!error && data) return data
    if (error instanceof FunctionsHttpError) {
      const details: unknown = await (error.context as Response).json().catch(() => null)
      const code = typeof details === 'object' && details && 'error' in details ? String(details.error) : ''
      throw new JudgeError(MESSAGES[code] ?? FALLBACK)
    }
    throw new JudgeError(
      navigator.onLine ? MESSAGES.runner_unavailable : 'You appear to be offline. Nothing was checked. Your code is saved in this browser.',
    )
  }
  return {
    // Sending no language for a problem keeps the server's own record in charge.
    run: ({ problemId, language, source, stdin }) =>
      call('execute-code', problemId ? { problemId, source, stdin } : { language, source, stdin }),
    submit: (input) => call('submit-solution', input),
  }
}
