/**
 * Names for how far a student has come. They are a reading of the total XP that the database reports, so they can
 * never disagree with it and cannot be earned in any other way. All 103 problems together are worth 9,100 XP.
 */
const LEVELS = [
  { from: 0, name: 'Hello World' },
  { from: 250, name: 'Decision Maker' },
  { from: 700, name: 'Loop Runner' },
  { from: 1400, name: 'Function Builder' },
  { from: 2500, name: 'Array Architect' },
  { from: 4000, name: 'Recursion Rider' },
  { from: 6000, name: 'Pointer Pro' },
  { from: 8000, name: 'Memory Master' },
]

export interface Level {
  number: number
  name: string
  from: number
  /** Null at the highest level. */
  next: { name: string; from: number } | null
}

export function levelFor(xp: number): Level {
  const index = Math.max(0, LEVELS.findLastIndex((level) => xp >= level.from))
  const { name, from } = LEVELS[index] ?? { name: '', from: 0 }
  return { number: index + 1, name, from, next: LEVELS[index + 1] ?? null }
}
