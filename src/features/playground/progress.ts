import type { Client } from '@/lib/supabase'

export type Status = 'new' | 'attempted' | 'solved'
export interface ProblemProgress {
  solved: boolean
  attempts: number
}
export interface Progress {
  byProblem: Record<string, ProblemProgress | undefined>
  xp: number
}
export interface ProgressStore {
  load(): Promise<Progress>
  /** The explanation of a problem this student has already solved, otherwise null. */
  explanation(problemId: string): Promise<string | null>
}

export const statusOf = (progress: Progress, id: string): Status => {
  const entry = progress.byProblem[id]
  if (!entry) return 'new'
  return entry.solved ? 'solved' : 'attempted'
}

export const isChallenge = (id: string) => id.startsWith('B')

export function createProgressStore(client: Client): ProgressStore {
  return {
    async load() {
      // Row-level security limits both tables to the signed-in student.
      const [rows, ledger] = await Promise.all([
        client.from('problem_progress').select('problem_id, attempts, first_solved_at'),
        client.from('xp_ledger').select('amount'),
      ])
      if (rows.error) throw rows.error
      if (ledger.error) throw ledger.error
      return {
        byProblem: Object.fromEntries(
          rows.data.map((r) => [r.problem_id, { solved: r.first_solved_at !== null, attempts: r.attempts }]),
        ),
        xp: ledger.data.reduce((sum, row) => sum + row.amount, 0),
      }
    },
    async explanation(problemId) {
      const { data, error } = await client.rpc('my_editorial', { p_problem: problemId })
      if (error) throw error
      return data
    },
  }
}
