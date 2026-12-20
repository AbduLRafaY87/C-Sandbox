import { labNumber } from '@/lib/sources'
import type { Client } from '@/lib/supabase'

export interface Topic {
  slug: string
  name: string
  summary: string
  language: string
  source_refs: string[]
}
export interface Lab {
  number: number
  title: string
  topics: Topic[]
}
export type LoadTopics = () => Promise<Lab[]>

export function createTopicLoader(client: Client): LoadTopics {
  return async () => {
    const [topics, manuals] = await Promise.all([
      client.from('topics').select('slug, name, summary, language, source_refs').order('position'),
      client.from('manual_sources').select('lab_number, title').order('lab_number'),
    ])
    if (topics.error) throw topics.error
    if (manuals.error) throw manuals.error
    // A topic belongs to the lab of its first source: the manual that introduces it.
    return manuals.data
      .map((m) => ({
        number: m.lab_number,
        title: m.title,
        topics: topics.data.filter((t) => labNumber(t.source_refs[0]) === m.lab_number),
      }))
      .filter((lab) => lab.topics.length > 0)
  }
}
