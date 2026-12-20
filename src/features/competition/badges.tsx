import {
  BookCheck,
  CalendarCheck,
  Crown,
  Flag,
  Medal,
  Mountain,
  RefreshCw,
  Sparkles,
  Star,
  Trophy,
  type LucideIcon,
} from 'lucide-react'
import type { Achievement } from './competition'

export const BADGES: Record<string, { name: string; how: string; icon: LucideIcon }> = {
  'first-solve': { name: 'First solve', how: 'Solve your first problem', icon: Sparkles },
  'ten-solved': { name: 'Ten down', how: 'Solve 10 problems', icon: Star },
  'fifty-solved': { name: 'Halfway there', how: 'Solve 50 problems', icon: Flag },
  'all-solved': { name: 'All one hundred', how: 'Solve all 100 problems', icon: Trophy },
  'topic-complete': { name: 'Topic complete', how: 'Solve every problem in one topic', icon: BookCheck },
  'first-advanced': { name: 'Steep climb', how: 'Solve an advanced problem', icon: Mountain },
  'never-gave-up': { name: 'Never gave up', how: 'Solve a problem after five or more tries', icon: RefreshCw },
  'five-days': { name: 'Regular practice', how: 'Practise on 5 different days', icon: CalendarCheck },
  'first-challenge': { name: 'Challenge accepted', how: 'Finish a big challenge', icon: Medal },
  'all-challenges': { name: 'Grand finisher', how: 'Finish all 3 big challenges', icon: Crown },
}

export function BadgeGrid({ achievements }: { achievements: Achievement[] }) {
  return (
    <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
      {achievements.map(({ slug, progress, goal, earnedAt }) => {
        const badge = BADGES[slug]
        if (!badge) return null
        const { icon: Icon, name, how } = badge
        return (
          <li key={slug} className="flex items-start gap-3.5">
            <span
              aria-hidden="true"
              className={`grid size-11 shrink-0 place-items-center rounded-full border-2 ${
                earnedAt ? 'border-gold bg-gold-tint text-brand-deep' : 'border-dashed border-line-strong text-muted'
              }`}
            >
              <Icon className="size-5" />
            </span>
            <div>
              <h3 className="font-semibold">{name}</h3>
              <p className="text-sm text-muted">{how}</p>
              <p className="text-sm font-medium">
                {earnedAt
                  ? `Earned ${new Date(earnedAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}`
                  : goal > 1 && `${progress} of ${goal}`}
              </p>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
