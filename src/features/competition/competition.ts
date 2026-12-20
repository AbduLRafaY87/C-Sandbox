import type { Client } from '@/lib/supabase'

export type Period = 'week' | 'all'

export interface RankRow {
  place: number
  name: string
  avatarSeed: string
  xp: number
  problems: number
  challenges: number
  isMe: boolean
}
export interface Standing {
  xp: number
  /** Null until the student has earned XP in this period. */
  place: number | null
  students: number
  nextPlace: number | null
  gap: number | null
}
export interface Records {
  practiceDays: number
  longestRun: number
  bestWeekXp: number
}
export interface Achievement {
  slug: string
  progress: number
  goal: number
  earnedAt: string | null
}
export interface CompetitionStore {
  ranking(period: Period): Promise<{ rows: RankRow[]; standing: Standing }>
  records(): Promise<Records>
  achievements(): Promise<Achievement[]>
  /** The badges that the first solve of this problem unlocked. */
  badgesFrom(problemId: string): Promise<string[]>
}

/** Every number comes from the database, which calculates it from saved results. */
export function createCompetitionStore(client: Client): CompetitionStore {
  async function achievements(): Promise<Achievement[]> {
    const { data, error } = await client.rpc('my_achievements')
    if (error) throw error
    return data.map((r) => ({ slug: r.slug, progress: r.progress, goal: r.goal, earnedAt: r.earned_at }))
  }
  return {
    achievements,
    async badgesFrom(problemId) {
      const [all, solve] = await Promise.all([
        achievements(),
        client.from('problem_progress').select('first_solved_at').eq('problem_id', problemId).maybeSingle(),
      ])
      if (solve.error) throw solve.error
      // A badge carries the time of the solve that completed it, taken from the same database clock.
      const at = solve.data?.first_solved_at
      return at ? all.filter((b) => b.earnedAt === at).map((b) => b.slug) : []
    },
    async ranking(period) {
      const [rows, standing] = await Promise.all([
        client.rpc('leaderboard', { p_period: period }),
        client.rpc('my_standing', { p_period: period }).single(),
      ])
      if (rows.error) throw rows.error
      if (standing.error) throw standing.error
      // The generated types do not know that these columns can be null.
      const mine = standing.data as { xp: number; place: number | null; students: number; next_place: number | null; gap: number | null }
      return {
        rows: rows.data.map((r) => ({
          place: r.place,
          name: r.display_name,
          avatarSeed: r.avatar_seed,
          xp: r.xp,
          problems: r.problems,
          challenges: r.challenges,
          isMe: r.is_me,
        })),
        standing: { xp: mine.xp, place: mine.place, students: mine.students, nextPlace: mine.next_place, gap: mine.gap },
      }
    },
    async records() {
      const { data, error } = await client.rpc('my_records').single()
      if (error) throw error
      return { practiceDays: data.practice_days, longestRun: data.longest_run, bestWeekXp: data.best_week_xp }
    },
  }
}
