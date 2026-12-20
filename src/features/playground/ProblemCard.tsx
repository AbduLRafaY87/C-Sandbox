import { Circle, CircleCheck, CircleDot } from 'lucide-react'
import { Link } from 'react-router'
import { DifficultyTag } from './DifficultyTag'
import { MODE_LABEL, type ProblemSummary } from './problems'
import type { Status } from './progress'
import { xpFor } from './xp'

export const STATUS: Record<Status, { label: string; icon: typeof Circle; className: string }> = {
  new: { label: 'Not started', icon: Circle, className: 'text-line-strong' },
  attempted: { label: 'In progress', icon: CircleDot, className: 'text-info' },
  solved: { label: 'Solved', icon: CircleCheck, className: 'text-success' },
}

export function ProblemCard({ problem: p, status }: { problem: ProblemSummary; status: Status }) {
  const { icon: Icon, className, label } = STATUS[status]
  return (
    <li className="contents">
      <Link to={`/playground/${p.id}`} className="card-link group flex min-h-36 flex-col p-4">
        <span className="flex items-center justify-between gap-3 text-sm">
          <span className="font-mono text-muted">{p.id}</span>
          <span className={`flex items-center gap-1.5 font-medium ${className}`}>
            {status !== 'new' && label}
            {status === 'new' && <span className="sr-only">{label}</span>}
            <Icon aria-hidden="true" className="size-4.5" />
          </span>
        </span>
        <span className="mt-2 block font-display text-[1.05rem] leading-snug font-bold transition-colors group-hover:text-brand">
          {p.title}
        </span>
        <span className="mt-0.5 block text-sm text-muted">
          {MODE_LABEL[p.mode]}, about {p.minutes} min
        </span>
        <span className="mt-auto flex items-center justify-between pt-3.5">
          <DifficultyTag difficulty={p.difficulty} />
          <span className={`font-mono text-sm font-semibold ${status === 'solved' ? 'text-muted' : 'text-gold-deep'}`}>
            {status === 'solved' ? `${xpFor(p)} XP earned` : `+${xpFor(p)} XP`}
          </span>
        </span>
      </Link>
    </li>
  )
}
