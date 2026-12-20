import type { Topic } from './learning'

export interface Recommendation {
  topic: Topic
  reason: string
}

const REPEATED: Record<string, string> = {
  compile_error: 'Several recent tries did not compile. The syntax section and the common mistakes will help.',
  wrong_answer: 'You are getting answers, but not the right ones yet. The worked example is a good place to look.',
  runtime_error: 'Several recent tries crashed. The common mistakes explain why that happens here.',
  time_limit: 'Several recent tries ran for too long. Check how the loops or calls in the example end.',
}

/**
 * Suggests one topic. A topic that is giving trouble comes first, then one that has been started,
 * then the next new one in course order. It is only a suggestion: every topic is always open.
 */
export function recommend(topics: Topic[]): Recommendation | null {
  const stuck = topics.find((t) => t.status === 'practice')
  if (stuck)
    return {
      topic: stuck,
      reason: REPEATED[stuck.commonProblem ?? ''] ?? 'A little more practice here will help.',
    }
  const started = topics.find((t) => t.status === 'learning')
  if (started) return { topic: started, reason: "You've started this one. Keep going while it's fresh." }
  const next = topics.find((t) => t.status === 'new')
  if (next)
    return {
      topic: next,
      reason: topics.some((t) => t.status === 'strong') ? 'This is the next topic in the course.' : 'This is where the course begins.',
    }
  return null
}
