import type { Client } from '@/lib/supabase'

export type Language = 'c' | 'cpp'
export type Mode = 'program' | 'function' | 'bugfix' | 'trace'
export type Difficulty = 'easy' | 'intermediate' | 'advanced'

export interface ProblemSummary {
  id: string
  title: string
  mode: Mode
  difficulty: Difficulty
  language: Language
  minutes: number
  topic: { slug: string; name: string; position: number }
}
export interface Sample {
  input: string
  output: string
}
export interface RubricPart {
  title: string
  points: number
}
export interface Problem extends ProblemSummary {
  objective: string
  statement: string
  inputFormat: string
  outputFormat: string
  constraints: string[]
  samples: Sample[]
  starterCode: string
  hints: string[]
  sources: string[]
  /** Big challenges only; empty for practice problems. */
  milestones: string[]
  rubric: RubricPart[]
}
export interface ProblemStore {
  list(): Promise<ProblemSummary[]>
  /** Null when there is no published problem with this id. */
  get(id: string): Promise<Problem | null>
}

export const MODE_LABEL: Record<Mode, string> = {
  program: 'Write a program',
  function: 'Complete a function',
  bugfix: 'Fix the bugs',
  trace: 'Predict the output',
}
export const DIFFICULTY_LABEL: Record<Difficulty, string> = { easy: 'Easy', intermediate: 'Intermediate', advanced: 'Advanced' }
export const LANGUAGE_LABEL: Record<Language, string> = { c: 'C17', cpp: 'C++17' }

const SUMMARY = 'id, title, mode, difficulty, language, estimated_minutes, topics!inner(slug, name, position)' as const
const DETAIL =
  `${SUMMARY}, objective, statement, input_format, output_format, constraints, samples, starter_code, hints, source_refs, milestones, rubric` as const

interface SummaryRow {
  id: string
  title: string
  mode: string
  difficulty: string
  language: string
  estimated_minutes: number
  topics: { slug: string; name: string; position: number }
}

// The database's check constraints guarantee these string values.
const toSummary = (row: SummaryRow): ProblemSummary => ({
  id: row.id,
  title: row.title,
  mode: row.mode as Mode,
  difficulty: row.difficulty as Difficulty,
  language: row.language as Language,
  minutes: row.estimated_minutes,
  topic: row.topics,
})

export function createProblemStore(client: Client): ProblemStore {
  return {
    async list() {
      const { data, error } = await client.from('problems').select(SUMMARY).order('position')
      if (error) throw error
      return data.map(toSummary)
    },
    async get(id) {
      const { data, error } = await client.from('problems').select(DETAIL).eq('id', id).maybeSingle()
      if (error) throw error
      if (!data) return null
      return {
        ...toSummary(data),
        objective: data.objective,
        statement: data.statement,
        inputFormat: data.input_format,
        outputFormat: data.output_format,
        constraints: data.constraints,
        samples: data.samples as unknown as Sample[],
        starterCode: data.starter_code,
        hints: data.hints,
        sources: data.source_refs,
        milestones: data.milestones,
        rubric: data.rubric as unknown as RubricPart[],
      }
    },
  }
}
