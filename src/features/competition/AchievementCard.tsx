import { ProgressBar } from '@/components/Progress'
import { BADGES } from './badges'
import type { Achievement } from './competition'

export function AchievementGrid({ achievements }: { achievements: Achievement[] }) {
  // Earned badges first, each group in its usual order.
  const sorted = [...achievements].sort((a, b) => Number(b.earnedAt !== null) - Number(a.earnedAt !== null))
  return (
    <ul className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
      {sorted.map((achievement) => (
        <AchievementCard key={achievement.slug} achievement={achievement} />
      ))}
    </ul>
  )
}

function AchievementCard({ achievement: { slug, progress, goal, earnedAt } }: { achievement: Achievement }) {
  const badge = BADGES[slug]
  if (!badge) return null
  const { icon: Icon, name, how } = badge
  return (
    <li
      className={`flex items-start gap-4 rounded-card border p-4 ${
        earnedAt ? 'border-gold bg-gold-tint' : 'border-line bg-surface'
      }`}
    >
      <span
        aria-hidden="true"
        className={`grid size-12 shrink-0 place-items-center rounded-full ${
          earnedAt ? 'bg-linear-to-br from-gold to-gold-deep text-white shadow-lift' : 'bg-sunken text-muted'
        }`}
      >
        <Icon className="size-5.5" />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="font-bold">{name}</h3>
        <p className="mt-0.5 text-sm text-muted">{how}</p>
        {earnedAt ? (
          <p className="mt-1 text-sm font-semibold text-gold-deep">
            Earned {new Date(earnedAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}
          </p>
        ) : (
          goal > 1 && (
            <div className="mt-2 flex items-center gap-3">
              <ProgressBar value={progress} max={goal} label={name} tone="gold" className="flex-1" />
              <p className="text-sm font-medium whitespace-nowrap">
                {progress} of {goal}
              </p>
            </div>
          )
        )}
      </div>
    </li>
  )
}
