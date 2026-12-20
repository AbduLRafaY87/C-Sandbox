import { labNumber } from '@/lib/sources'
import type { Client } from '@/lib/supabase'

/** How a topic is going, calculated by the database from the student's own submissions. */
export type TopicStatus = 'new' | 'learning' | 'practice' | 'strong'

export interface Topic {
  slug: string
  name: string
  summary: string
  sources: string[]
  status: TopicStatus
  solved: number
  total: number
  /** A kind of failure that keeps coming back in this topic, such as compile_error. */
  commonProblem: string | null
}
export interface Lab {
  number: number
  title: string
  topics: Topic[]
}
export interface Check {
  question: string
  options: string[]
  answer: number
  explanation: string
}
export interface Lesson {
  slug: string
  minutes: number
  objectives: string[]
  explanation: string
  syntax: string
  exampleCode: string
  exampleInput: string | null
  /** Null when the example is a plan that cannot be run. */
  exampleOutput: string | null
  steps: string[]
  mistakes: { title: string; text: string }[]
  checks: Check[]
}
export interface PracticeLink {
  id: string
  title: string
  difficulty: string
}
export interface LearningStore {
  labs(): Promise<Lab[]>
  /** Null when there is no lesson with this slug. */
  lesson(slug: string): Promise<Lesson | null>
  practice(slug: string): Promise<PracticeLink[]>
}

export const STATUS_LABEL: Record<TopicStatus, string> = {
  new: 'New',
  learning: 'Learning',
  practice: 'Needs practice',
  strong: 'Strong',
}

/** How far a topic is, counted in solved problems. `status` adds how well it is going. */
export type Completion = 'completed' | 'progress' | 'new'
export const COMPLETION_LABEL: Record<Completion, string> = {
  completed: 'Completed',
  progress: 'In progress',
  new: 'Not started',
}
export function completionOf({ status, solved, total }: Topic): Completion {
  if (total > 0 && solved >= total) return 'completed'
  return status === 'new' && solved === 0 ? 'new' : 'progress'
}

export function createLearningStore(client: Client): LearningStore {
  return {
    async labs() {
      const [topics, manuals, mine] = await Promise.all([
        client.from('topics').select('slug, name, summary, source_refs').order('position'),
        client.from('manual_sources').select('lab_number, title').order('lab_number'),
        client.rpc('my_topics'),
      ])
      if (topics.error) throw topics.error
      if (manuals.error) throw manuals.error
      if (mine.error) throw mine.error
      const bySlug = new Map(mine.data.map((t) => [t.topic_slug, t]))
      const all = topics.data.map((t): Topic => {
        const own = bySlug.get(t.slug)
        return {
          slug: t.slug,
          name: t.name,
          summary: t.summary,
          sources: t.source_refs,
          status: (own?.status ?? 'new') as TopicStatus,
          solved: own?.solved ?? 0,
          total: own?.total ?? 0,
          commonProblem: own?.common_problem ?? null,
        }
      })
      // A topic belongs to the lab of its first source: the manual that covers it most directly.
      return manuals.data
        .map((m) => ({
          number: m.lab_number,
          title: m.title,
          topics: all.filter((t) => labNumber(t.sources[0]) === m.lab_number),
        }))
        .filter((lab) => lab.topics.length > 0)
    },
    async lesson(slug) {
      const { data, error } = await client.from('lessons').select('*').eq('topic_slug', slug).maybeSingle()
      if (error) throw error
      if (!data) return null
      return {
        slug: data.topic_slug,
        minutes: data.minutes,
        objectives: data.objectives,
        explanation: data.explanation,
        syntax: data.syntax,
        exampleCode: data.example_code,
        exampleInput: data.example_input,
        exampleOutput: data.example_output,
        steps: data.steps,
        mistakes: data.mistakes as unknown as Lesson['mistakes'],
        checks: data.checks as unknown as Check[],
      }
    },
    async practice(slug) {
      const columns = 'id, title, difficulty'
      const own = await client.from('problems').select(columns).eq('topic_slug', slug).order('position')
      if (own.error) throw own.error
      if (own.data.length >= 3) return own.data
      // Small topics also link to problems that use them as a second topic.
      const related = await client.from('problems').select(columns).contains('related_topics', [slug]).order('position').limit(6)
      if (related.error) throw related.error
      return [...own.data, ...related.data]
    },
  }
}
