import { ChevronRight, Search } from 'lucide-react'
import { useCallback, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useServices } from '@/app/services'
import { LoadStatus } from '@/components/LoadStatus'
import { useProfile } from '@/features/session/session-context'
import { useLoad } from '@/lib/use-load'
import { DIFFICULTY_LABEL, MODE_LABEL, type ProblemSummary } from './problems'

const TOTAL_PLANNED = 100

export function PlaygroundPage() {
  const { displayName } = useProfile()
  const { problems } = useServices()
  const load = useCallback(() => problems.list(), [problems])
  const [state, retry] = useLoad(load)

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="min-w-0">
          <h1 className="text-4xl font-bold tracking-tight break-words">What will you solve, {displayName}?</h1>
          {state.status === 'ready' && (
            <p className="mt-3 max-w-prose text-muted">
              {state.data.length} of {TOTAL_PLANNED} problems are ready, and more are being written. The site doesn't
              record which ones you've solved yet.
            </p>
          )}
        </div>
        <Link
          to="/playground/scratch"
          className="inline-flex min-h-11 items-center rounded-lg border border-line-strong bg-surface px-5 font-semibold hover:border-brand hover:text-brand"
        >
          Open the scratch pad
        </Link>
      </div>
      <div className="mt-8">
        {state.status === 'ready' ? (
          <Library problems={state.data} />
        ) : (
          <LoadStatus
            label="Loading problems…"
            message={state.status === 'error' ? state.message : undefined}
            onRetry={retry}
          />
        )}
      </div>
    </>
  )
}

const searchText = (p: ProblemSummary) =>
  `${p.id} ${p.title} ${p.topic.name} ${MODE_LABEL[p.mode]} ${p.language === 'cpp' ? 'c++' : ''}`.toLowerCase()

function Library({ problems }: { problems: ProblemSummary[] }) {
  // Filters live in the address, so Back returns to the same list.
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const topic = params.get('topic') ?? ''
  const difficulty = params.get('difficulty') ?? ''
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
      words.every((word) => searchText(p).includes(word)),
  )

  return (
    <>
      <search className="grid gap-4 sm:grid-cols-[2fr_1.5fr_1fr]">
        <label className="font-semibold">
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
        <Filter label="Topic" value={topic} onChange={(value) => set('topic', value)}>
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
      </search>
      <p role="status" className="mt-5 text-sm text-muted">
        {shown.length === 1 ? '1 problem' : `${shown.length} problems`}
      </p>
      {shown.length > 0 ? (
        <ul className="mt-2 divide-y divide-line border-y border-line-strong">
          {shown.map((p) => (
            <ProblemRow key={p.id} problem={p} />
          ))}
        </ul>
      ) : (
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
    </>
  )
}

function ProblemRow({ problem: p }: { problem: ProblemSummary }) {
  return (
    <li>
      <Link
        to={`/playground/${p.id}`}
        className="group grid grid-cols-[3rem_1fr_auto] items-center gap-x-3 py-4 hover:bg-surface sm:px-3"
      >
        <span className="font-mono text-sm text-muted">{p.id}</span>
        <span className="min-w-0">
          <span className="block text-lg leading-snug font-semibold group-hover:text-brand">{p.title}</span>
          <span className="block text-sm text-muted">
            {p.topic.name} · {MODE_LABEL[p.mode]}
            {p.language === 'cpp' && ' · C++'}
          </span>
        </span>
        <span className="flex items-center gap-3 text-right text-sm">
          <span>
            <span className="block font-semibold">{DIFFICULTY_LABEL[p.difficulty]}</span>
            <span className="text-muted">{p.minutes} min</span>
          </span>
          <ChevronRight aria-hidden="true" className="hidden size-5 text-muted sm:block" />
        </span>
      </Link>
    </li>
  )
}

interface FilterProps {
  label: string
  value: string
  onChange: (value: string) => void
  children: ReactNode
}
function Filter({ label, value, onChange, children }: FilterProps) {
  return (
    <label className="font-semibold">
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
