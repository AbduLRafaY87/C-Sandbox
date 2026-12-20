import type { Difficulty } from './problems'
import { isChallenge } from './progress'

/** What a first solve earns. The database decides the real award; these are the same published values, for display. */
export const XP: Record<Difficulty | 'challenge', number> = { easy: 50, intermediate: 100, advanced: 150, challenge: 300 }

export const xpFor = (problem: { id: string; difficulty: Difficulty }) =>
  isChallenge(problem.id) ? XP.challenge : XP[problem.difficulty]
