import { Circle, CircleCheck, CircleDot, Search } from 'lucide-react'
import { useCallback, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useServices } from '@/app/services'
import { LoadStatus } from '@/components/LoadStatus'
import { PageTitle } from '@/components/PageTitle'
import { useProfile } from '@/features/session/session-context'
import { useLoad } from '@/lib/use-load'
import { DIFFICULTY_LABEL, MODE_LABEL, type ProblemSummary } from './problems'
import { isChallenge, statusOf, type Progress, type Status } from './progress'

const STATUS: Record<Status, { label: string; icon: typeof Circle; className: string }> = {
  new: { label: 'Not started', icon: Circle, className: 'text-line-strong' },
  attempted: { label: 'Attempted', icon: CircleDot, className: 'text-info' },
  solved: { label: 'Solved', icon: CircleCheck, className: 'text-success' },
}

export function PlaygroundPage() {
  const { problems, progress } = useServices()
  const load = useCallback(() => Promise.all([problems.list(), progress.load()]), [problems, progress])
  const [state, retry] = useLoad(load)

  if (state.status !== 'ready')
    return (
      <LoadStatus
        label="Loading problems…"
        message={state.status === 'error' ? state.message : undefined}
        onRetry={retry}
      />
    )
  const [all, mine] = state.data
  return (
    <>
      <PageTitle>Playground</PageTitle>
      <Overview problems={all} progress={mine} />
      <Library problems={all} progress={mine} />
    </>
  )
}

function Overview({ problems, progress }: { problems: ProblemSummary[]; progress: Progress }) {
  const { displayName } = useProfile()
  const practice = problems.filter((p) => !isChallenge(p.id))
  const challenges = problems.filter((p) => isChallenge(p.id))
  const solvedIn = (list: ProblemSummary[]) => list.filter((p) => statusOf(progress, p.id) === 'solved').length
  const solved = solvedIn(practice)
  // An unfinished attempt comes first, then the next problem in course order.
  const next =
    problems.find((p) => statusOf(progress, p.id) === 'attempted') ??
    problems.find((p) => statusOf(progress, p.id) === 'new')

  return (
    <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
      <div className="w-full max-w-xl min-w-0">
        <h1 className="text-4xl font-bold tracking-tight break-words">
          {solved === 0 ? `Let's write some C, ${displayName}` : `Keep going, ${displayName}`}
        </h1>
        <div className="mt-5 flex flex-wrap items-baseline justify-between gap-x-6">
          <p>
            <span className="font-display text-2xl font-bold">{solved}</span> of {practice.length} problems solved
          </p>
          <p className="text-muted">
            {solvedIn(challenges)} of {challenges.length} big challenges · {progress.xp} XP
          </p>
        </div>
        <div
          role="progressbar"
          aria-label="Practice problems solved"
          aria-valuemin={0}
          aria-valuemax={practice.length}
          aria-valuenow={solved}
          className="mt-2 h-2.5 overflow-hidden rounded-full bg-line"
        >
          <div
            className="h-full rounded-full bg-brand"
            style={{ width: practice.length ? `${(solved / practice.length) * 100}%` : 0 }}
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        {next && (
          <Link
            to={`/playground/${next.id}`}
            className="inline-flex min-h-11 items-center rounded-lg bg-brand px-5 font-semibold text-white hover:bg-brand-deep"
          >
            {statusOf(progress, next.id) === 'attempted' ? 'Continue' : 'Start'} {next.id}
          </Link>
        )}
        <Link
          to="/playground/scratch"
          className="inline-flex min-h-11 items-center rounded-lg border border-line-strong bg-surface px-5 font-semibold hover:border-brand hover:text-brand"
        >
          Scratch pad
        </Link>
      </div>
    </div>
  )
}

const searchText = (p: ProblemSummary) =>
  `${p.id} ${p.title} ${p.topic.name} ${MODE_LABEL[p.mode]} ${isChallenge(p.id) ? 'big challenge' : ''}`.toLowerCase()

function Library({ problems, progress }: { problems: ProblemSummary[]; progress: Progress }) {
  // Filters live in the address, so Back returns to the same list.
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const topic = params.get('topic') ?? ''
  const difficulty = params.get('difficulty') ?? ''
  const status = params.get('status') ?? ''
  const set = (name: string, value: string) =>
    setParams(
      (current) => {
        if (value) current.set(name, value)
        else current.delete(name)
        return current
      },
      { replace: true },
    )

  const topics = [...new Map(problems.map((p) => [p.topic.slug, p.topic])).values()].sort(
    (a, b) => a.position - b.position,
  )
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const shown = problems.filter(
    (p) =>
      (!topic || p.topic.slug === topic) &&
      (!difficulty || p.difficulty === difficulty) &&
      (!status || statusOf(progress, p.id) === status) &&
      words.every((word) => searchText(p).includes(word)),
  )
  const groups = [
    ...topics.map((t) => ({
      key: t.slug,
      name: t.name,
      items: shown.filter((p) => !isChallenge(p.id) && p.topic.slug === t.slug),
    })),
    { key: 'challenges', name: 'Big challenges', items: shown.filter((p) => isChallenge(p.id)) },
  ].filter((group) => group.items.length > 0)

  return (
    <>
      <search className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-[2fr_1.6fr_1fr_1fr]">
        <label className="col-span-2 font-semibold sm:col-span-1">
          Search
          <span className="relative mt-1 block">
            <Search aria-hidden="true" className="absolute top-3.5 left-3 size-4 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(event) => set('q', event.target.value)}
              placeholder="Title, topic or number"
              className="min-h-11 w-full rounded-lg border border-line-strong bg-surface pr-3 pl-9 font-normal placeholder:text-muted"
            />
          </span>
        </label>
        <Filter label="Topic" className="col-span-2 sm:col-span-1" value={topic} onChange={(value) => set('topic', value)}>
          <option value="">All topics</option>
          {topics.map((t) => (
            <option key={t.slug} value={t.slug}>
              {t.name}
            </option>
          ))}
        </Filter>
        <Filter label="Difficulty" value={difficulty} onChange={(value) => set('difficulty', value)}>
          <option value="">Any</option>
          {Object.entries(DIFFICULTY_LABEL).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Filter>
        <Filter label="Progress" value={status} onChange={(value) => set('status', value)}>
          <option value="">Any</option>
          {Object.entries(STATUS).map(([value, { label }]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Filter>
      </search>
      <p role="status" className="mt-5 text-sm text-muted">
        {shown.length === 1 ? '1 problem' : `${shown.length} problems`}
      </p>
      {groups.length === 0 && (
        <div className="mt-2 border-y border-line-strong py-8">
          <p className="font-semibold">No problems match.</p>
          <button
            type="button"
            onClick={() => setParams({}, { replace: true })}
            className="min-h-11 font-semibold text-brand underline"
          >
            Clear search and filters
          </button>
        </div>
      )}
      {groups.map((group) => (
        <section key={group.key} aria-labelledby={`group-${group.key}`} className="mt-8">
          <h2 id={`group-${group.key}`} className="border-b border-line-strong pb-2 text-xl font-bold">
            {group.name}
          </h2>
          <ul className="divide-y divide-line">
            {group.items.map((p) => (
              <ProblemRow key={p.id} problem={p} status={statusOf(progress, p.id)} />
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}

function ProblemRow({ problem: p, status }: { problem: ProblemSummary; status: Status }) {
  const { icon: Icon, className, label } = STATUS[status]
  return (
    <li>
      <Link
        to={`/playground/${p.id}`}
        className="group grid grid-cols-[1.25rem_1fr_auto] items-center gap-x-3 py-3.5 hover:bg-surface sm:grid-cols-[1.25rem_3rem_1fr_auto] sm:px-3"
      >
        <Icon aria-hidden="true" className={`size-5 ${className}`} />
        <span className="hidden font-mono text-sm text-muted sm:block">{p.id}</span>
        <span className="min-w-0">
          <span className="block text-lg leading-snug font-semibold group-hover:text-brand">{p.title}</span>
          <span className="block text-sm text-muted">
            {MODE_LABEL[p.mode]}
            {status !== 'new' && ` · ${label}`}
          </span>
        </span>
        <span className="text-right text-sm">
          <span className="block font-semibold">{DIFFICULTY_LABEL[p.difficulty]}</span>
          <span className="text-muted">{p.minutes} min</span>
        </span>
      </Link>
    </li>
  )
}

interface FilterProps {
  label: string
  className?: string
  value: string
  onChange: (value: string) => void
  children: ReactNode
}
function Filter({ label, className = '', value, onChange, children }: FilterProps) {
  return (
    <label className={`font-semibold ${className}`}>
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 block min-h-11 w-full rounded-lg border border-line-strong bg-surface px-3 font-normal"
      >
        {children}
      </select>
    </label>
  )
}
