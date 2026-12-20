import { ArrowRight, Search, SquarePen } from 'lucide-react'
import { useCallback, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useServices } from '@/app/services'
import { buttonClass } from '@/components/Button'
import { LoadStatus } from '@/components/LoadStatus'
import { PageTitle } from '@/components/PageTitle'
import { ProgressRing } from '@/components/Progress'
import { useProfile } from '@/features/session/session-context'
import { useLoad } from '@/lib/use-load'
import { ProblemCard, STATUS } from './ProblemCard'
import { DIFFICULTY_LABEL, MODE_LABEL, type ProblemSummary } from './problems'
import { isChallenge, statusOf, type Progress } from './progress'
import { xpFor } from './xp'

const countSolved = (list: ProblemSummary[], progress: Progress) =>
  list.filter((p) => statusOf(progress, p.id) === 'solved').length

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
  const solved = countSolved(practice, progress)
  // An unfinished attempt comes first, then the next problem in course order.
  const next =
    problems.find((p) => statusOf(progress, p.id) === 'attempted') ??
    problems.find((p) => statusOf(progress, p.id) === 'new')
  const started = next && statusOf(progress, next.id) === 'attempted'

  return (
    <section className="relative isolate overflow-hidden rounded-panel bg-night text-white">
      <CodeShape />
      <div className="grid gap-8 p-6 sm:p-9 lg:grid-cols-[1fr_auto] lg:items-center lg:gap-14">
        <div className="min-w-0">
          <h1 className="text-3xl font-extrabold break-words sm:text-4xl">
            {solved === 0 ? `Let's write some C, ${displayName}` : `Keep going, ${displayName}`}
          </h1>
          {next ? (
            <div className="mt-6 flex max-w-2xl flex-wrap items-center justify-between gap-x-6 gap-y-4 rounded-card border border-night-line bg-night-raised/80 p-4 sm:p-5">
              <div className="min-w-0">
                <p className="text-sm text-night-muted">{started ? 'Pick up where you left off' : 'Up next for you'}</p>
                <p className="mt-1 font-display text-lg leading-snug font-bold">{next.title}</p>
                <p className="mt-1 text-sm text-night-muted">
                  {next.topic.name} · about {next.minutes} min · {xpFor(next)} XP
                </p>
              </div>
              <Link to={`/playground/${next.id}`} className={buttonClass('primary', 'group')}>
                {started ? 'Continue' : 'Start'} {next.id}
                <ArrowRight aria-hidden="true" className="size-4.5 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          ) : (
            <p className="mt-4 text-lg">You have solved everything here. That is the whole course.</p>
          )}
        </div>
        <div className="flex items-center gap-6 sm:gap-8">
          <ProgressRing value={solved} max={practice.length} label="Practice problems solved">
            <span className="font-display text-4xl font-extrabold">{solved}</span>
            <span className="text-sm text-night-muted">of {practice.length} solved</span>
          </ProgressRing>
          <dl className="space-y-3">
            <div>
              <dt className="text-sm text-night-muted">XP earned</dt>
              <dd className="font-display text-2xl font-extrabold text-gold">{progress.xp} XP</dd>
            </div>
            <div>
              <dt className="text-sm text-night-muted">Big challenges</dt>
              <dd className="font-display text-2xl font-extrabold">
                {countSolved(challenges, progress)} of {challenges.length}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  )
}

const PROGRAM: { indent: number; words: number[] }[] = [
  { indent: 0, words: [3, 9] },
  { indent: 0, words: [6, 4, 5] },
  { indent: 0, words: [] },
  { indent: 0, words: [5, 7] },
  { indent: 3, words: [2, 10, 4] },
  { indent: 6, words: [2, 6, 3, 5] },
  { indent: 3, words: [2, 3] },
  { indent: 0, words: [1] },
  { indent: 0, words: [4, 8] },
]

/** A quiet decoration: the outline of a small program. */
function CodeShape() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute top-0 right-0 -z-1 hidden h-full w-1/2 flex-col justify-center gap-3 opacity-[0.08] mask-l-from-10% md:flex"
    >
      {PROGRAM.map((line, i) => (
        <div key={i} className="flex h-2.5 gap-2.5" style={{ paddingLeft: `${line.indent}rem` }}>
          {line.words.map((width, j) => (
            <span key={j} className={`rounded-full ${j === 1 ? 'bg-rose' : 'bg-white'}`} style={{ width: `${width * 1.3}rem` }} />
          ))}
        </div>
      ))}
    </div>
  )
}

const searchText = (p: ProblemSummary) =>
  `${p.id} ${p.title} ${p.topic.name} ${MODE_LABEL[p.mode]} ${isChallenge(p.id) ? 'big challenge' : ''}`.toLowerCase()

interface TopicGroup {
  slug: string
  name: string
  items: ProblemSummary[]
}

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

  const topics: TopicGroup[] = [...new Map(problems.map((p) => [p.topic.slug, p.topic])).values()]
    .sort((a, b) => a.position - b.position)
    .map(({ slug, name }) => ({ slug, name, items: problems.filter((p) => !isChallenge(p.id) && p.topic.slug === slug) }))
    .concat({ slug: 'challenges', name: 'Big challenges', items: problems.filter((p) => isChallenge(p.id)) })
    .filter((group) => group.items.length > 0)

  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const matches = (p: ProblemSummary) =>
    (!difficulty || p.difficulty === difficulty) &&
    (!status || statusOf(progress, p.id) === status) &&
    words.every((word) => searchText(p).includes(word))
  const groups = topics
    .filter((group) => !topic || group.slug === topic)
    .map((group) => ({ ...group, shown: group.items.filter(matches) }))
    .filter((group) => group.shown.length > 0)
  const count = groups.reduce((sum, group) => sum + group.shown.length, 0)

  return (
    <div className="mt-9 lg:grid lg:grid-cols-[15rem_1fr] lg:gap-10">
      <TopicRail topics={topics} progress={progress} value={topic} onChange={(v) => set('topic', v)} />
      <div className="min-w-0">
        <search className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-[1fr_11rem_11rem]">
          <label className="relative col-span-2 sm:col-span-3 lg:col-span-1">
            <span className="sr-only">Search</span>
            <Search aria-hidden="true" className="absolute top-3.5 left-3.5 size-4.5 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(event) => set('q', event.target.value)}
              placeholder="Search by title, topic or number"
              className="field min-h-12 w-full pr-3 pl-11"
            />
          </label>
          <Filter
            label="Topic"
            className="col-span-2 sm:col-span-1 lg:hidden"
            value={topic}
            onChange={(v) => set('topic', v)}
          >
            <option value="">All topics</option>
            {topics.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.name}
              </option>
            ))}
          </Filter>
          <Filter label="Difficulty" value={difficulty} onChange={(v) => set('difficulty', v)}>
            <option value="">Any difficulty</option>
            {Object.entries(DIFFICULTY_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Filter>
          <Filter label="Progress" value={status} onChange={(v) => set('status', v)}>
            <option value="">Any progress</option>
            {Object.entries(STATUS).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Filter>
        </search>
        <div className="mt-4 flex items-center justify-between gap-4">
          <p role="status" className="text-sm text-muted">
            {count === 1 ? '1 problem' : `${count} problems`}
          </p>
          <Link
            to="/playground/scratch"
            className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold hover:text-brand"
          >
            <SquarePen aria-hidden="true" className="size-4" /> Open the scratch pad
          </Link>
        </div>
        {groups.length === 0 && (
          <div className="card mt-3 px-6 py-12 text-center">
            <p className="font-display text-xl font-bold">No problems match.</p>
            <button
              type="button"
              onClick={() => setParams({}, { replace: true })}
              className="mt-1 min-h-11 font-semibold text-brand underline underline-offset-4"
            >
              Clear search and filters
            </button>
          </div>
        )}
        {groups.map((group) => (
          <section key={group.slug} aria-labelledby={`group-${group.slug}`} className="mt-5 mb-10">
            <div className="mb-4 flex items-baseline justify-between gap-4">
              <h2 id={`group-${group.slug}`} className="text-xl font-bold">
                {group.name}
              </h2>
              <p className="text-sm whitespace-nowrap text-muted">
                {countSolved(group.items, progress)} of {group.items.length} solved
              </p>
            </div>
            <ul className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
              {group.shown.map((p) => (
                <ProblemCard key={p.id} problem={p} status={statusOf(progress, p.id)} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}

interface RailProps {
  topics: TopicGroup[]
  progress: Progress
  value: string
  onChange: (value: string) => void
}

/** The course at a glance. On small screens a select takes its place. */
function TopicRail({ topics, progress, value, onChange }: RailProps) {
  const row =
    'w-full rounded-control px-3 py-2 text-left text-sm font-medium transition-colors hover:bg-sunken aria-pressed:bg-brand-tint aria-pressed:text-brand-deep'
  return (
    <div className="hidden lg:block">
      <div
        role="group"
        aria-label="Topics"
        className="sticky top-22 -ml-3 max-h-[calc(100dvh-7rem)] space-y-0.5 overflow-y-auto pb-6 [scrollbar-color:var(--color-line)_transparent] [scrollbar-width:thin]"
      >
        <button type="button" aria-pressed={value === ''} onClick={() => onChange('')} className={row}>
          All topics
        </button>
        {topics.map((topic) => {
          const solved = countSolved(topic.items, progress)
          return (
            <button
              key={topic.slug}
              type="button"
              aria-pressed={value === topic.slug}
              onClick={() => onChange(value === topic.slug ? '' : topic.slug)}
              className={row}
            >
              <span className="flex items-baseline justify-between gap-3">
                <span>{topic.name}</span>
                <span className="font-mono text-xs text-muted">
                  {solved}/{topic.items.length}
                </span>
              </span>
            </button>
          )
        })}
      </div>
    </div>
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
    <label className={className}>
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="field min-h-12 w-full px-3 font-medium"
      >
        {children}
      </select>
    </label>
  )
}
