/** The contract every code-execution provider implements. Nothing outside judge0.ts knows about Judge0. */
export type Language = 'c' | 'cpp'

export interface Job {
  language: Language
  source: string
  stdin: string
}

export type Outcome = 'ok' | 'compile_error' | 'runtime_error' | 'time_limit' | 'memory_limit' | 'output_limit'

export interface JobResult {
  outcome: Outcome
  stdout: string
  stderr: string
  /** Compiler messages. Also present on success when there are warnings. */
  compilerOutput: string
  exitCode: number | null
  /** POSIX signal number when the program crashed, e.g. 11 for a segmentation fault. */
  signal: number | null
  timeMs: number | null
}

export interface CodeRunner {
  /** Runs every job in isolation and returns results in the same order. Throws RunnerError if it cannot. */
  run(jobs: Job[]): Promise<JobResult[]>
}

export type RunnerErrorKind = 'unavailable' | 'busy' | 'timeout' | 'misconfigured'

export class RunnerError extends Error {
  readonly kind: RunnerErrorKind
  constructor(kind: RunnerErrorKind, message: string) {
    super(message)
    this.name = 'RunnerError'
    this.kind = kind
  }
}
