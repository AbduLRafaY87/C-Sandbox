import type { JobResult, Outcome } from './runner.ts'

export const STUDENT_CODE = '{{STUDENT_CODE}}'

/** Function problems are compiled inside a private main(). The replacement is literal, so "$&" in code is safe. */
export const assemble = (harness: string | null, code: string) => (harness ? harness.replace(STUDENT_CODE, () => code) : code)

/** Ignores trailing spaces on a line and blank lines at the end. Everything else must match. */
export const normalizeOutput = (text: string) =>
  text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .trimEnd()

export type Verdict = 'accepted' | 'wrong_answer' | Exclude<Outcome, 'ok'>

export interface Grade {
  verdict: Verdict
  passed: number
  total: number
  unit: 'tests' | 'lines'
}

/** Turns per-test results into the only facts a student may see about hidden tests. */
export function gradeTests(results: JobResult[], expected: string[]): Grade {
  const verdicts = results.map((r, i): Verdict => {
    if (r.outcome !== 'ok') return r.outcome
    return normalizeOutput(r.stdout) === normalizeOutput(expected[i] ?? '') ? 'accepted' : 'wrong_answer'
  })
  const passed = verdicts.filter((v) => v === 'accepted').length
  const total = expected.length
  if (verdicts.includes('compile_error')) return { verdict: 'compile_error', passed: 0, total, unit: 'tests' }
  return { verdict: verdicts.find((v) => v !== 'accepted') ?? 'accepted', passed, total, unit: 'tests' }
}

/** Compares a typed prediction with a trace problem's output, line by line. */
export function gradeTrace(answer: string, expected: string): Grade {
  const want = normalizeOutput(expected)
  const got = normalizeOutput(answer)
  const wantLines = want.split('\n')
  const gotLines = got.split('\n')
  const passed = wantLines.filter((line, i) => gotLines[i] === line).length
  return { verdict: got === want ? 'accepted' : 'wrong_answer', passed, total: wantLines.length, unit: 'lines' }
}
