import { ArrowLeft, ArrowRight, BookOpen, ChevronLeft, CircleCheck, Lightbulb } from 'lucide-react'
import { useCallback, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { useServices } from '@/app/services'
import { buttonClass } from '@/components/Button'
import { LoadStatus } from '@/components/LoadStatus'
import { PageTitle } from '@/components/PageTitle'
import { Inline, Prose } from '@/components/Prose'
import { BADGES } from '@/features/competition/badges'
import { describeError } from '@/features/session/profile-service'
import { describeSource } from '@/lib/sources'
import { useLoad } from '@/lib/use-load'
import { DifficultyTag } from './DifficultyTag'
import type { SubmitResult } from './judge'
import { LANGUAGE_LABEL, MODE_LABEL, type Problem, type ProblemSummary } from './problems'
import { isChallenge, statusOf } from './progress'
import { Output } from './ResultPanel'
import { SplitPane } from './SplitPane'
import { Workspace } from './Workspace'
import { xpFor } from './xp'

export function ProblemPage() {
  const { id = '' } = useParams()
  const { problems, progress } = useServices()
  const load = useCallback(
    () => Promise.all([problems.get(id), problems.list(), progress.load()]),
    [problems, progress, id],
  )
  const [state, retry] = useLoad(load)

  if (state.status !== 'ready')
    return (
      <div className="p-6">
        <LoadStatus
          label="Loading the problem…"
          message={state.status === 'error' ? state.message : undefined}
          onRetry={retry}
        />
      </div>
    )

  const [problem, all, mine] = state.data
  if (!problem)
    return (
      <div className="mx-auto max-w-xl px-6 py-20 text-center">
        <h1 className="text-3xl font-extrabold">There's no problem here yet</h1>
        <p className="mt-2 text-muted">It may still be in progress, or the address may be wrong.</p>
        <Link to="/playground" className={buttonClass('primary', 'mt-6')}>
          See all problems
        </Link>
      </div>
    )

  return <Solve key={problem.id} problem={problem} all={all} solvedBefore={statusOf(mine, problem.id) === 'solved'} />
}

function Solve({ problem, all, solvedBefore }: { problem: Problem; all: ProblemSummary[]; solvedBefore: boolean }) {
  const { competition } = useServices()
  const [solved, setSolved] = useState(solvedBefore)
  const [newBadges, setNewBadges] = useState<string[]>([])

  async function graded(result: SubmitResult) {
    if (result.verdict !== 'accepted' || !result.saved) return
    setSolved(true)
    if (!result.firstSolve) return
    try {
      setNewBadges(await competition.badgesFrom(problem.id))
    } catch {
      // The badge is safe in the database and appears on the Competition page. Solving the problem is the news here.
    }
  }
  const next = all[all.findIndex((p) => p.id === problem.id) + 1]

  return (
    <>
      <PageTitle>{`${problem.id} ${problem.title}`}</PageTitle>
      <SplitPane
        left={<Brief problem={problem} all={all} solved={solved} revisiting={solvedBefore} />}
        right={
          <Workspace
            taskId={problem.id}
            title={`${problem.id} ${problem.title}`}
            problemId={problem.id}
            mode={problem.mode}
            language={problem.language}
            starterCode={problem.starterCode}
            samples={problem.samples}
            onGraded={(result) => void graded(result)}
            next={
              <>
                <NewBadges slugs={newBadges} />
                {next && (
                  <Link to={`/playground/${next.id}`} className={buttonClass('primary', 'group max-w-full whitespace-normal!')}>
                    Next: {next.title}
                    <ArrowRight
                      aria-hidden="true"
                      className="size-4 shrink-0 transition-transform group-hover:translate-x-1"
                    />
                  </Link>
                )}
              </>
            }
          />
        }
      />
    </>
  )
}

function NewBadges({ slugs }: { slugs: string[] }) {
  const badges = slugs.flatMap((slug) => BADGES[slug] ?? [])
  if (badges.length === 0) return null
  return (
    <ul aria-label="New badges" className="mb-4 space-y-2">
      {badges.map(({ name, how, icon: Icon }) => (
        <li
          key={name}
          className="flex animate-award items-center gap-3.5 rounded-card border border-gold bg-gold-tint px-4 py-3"
        >
          <span
            aria-hidden="true"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-linear-to-br from-gold to-gold-deep text-white"
          >
            <Icon className="size-5" />
          </span>
          <span>
            <span className="block font-display font-bold">New badge: {name}</span>
            <span className="block text-sm text-muted">{how}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

interface BriefProps {
  problem: Problem
  all: ProblemSummary[]
  solved: boolean
  /** Solved on an earlier visit, so the explanation is no longer on screen next to the result. */
  revisiting: boolean
}
function Brief({ problem, all, solved, revisiting }: BriefProps) {
  const index = all.findIndex((p) => p.id === problem.id)
  const previous = all[index - 1]
  const next = all[index + 1]
  const step = 'grid size-9 place-items-center rounded-lg transition hover:bg-sunken hover:text-brand'

  return (
    <section
      aria-label="Problem"
      className="bg-surface [scrollbar-color:var(--color-line)_transparent] [scrollbar-width:thin] lg:h-full lg:overflow-y-auto lg:rounded-card lg:border lg:border-line lg:shadow-card"
    >
      <nav
        aria-label="Problems"
        className="sticky top-0 z-2 hidden items-center justify-between border-b border-line bg-surface/95 px-3 py-1.5 text-sm backdrop-blur-sm lg:flex"
      >
        <BriefNavigation previous={previous} next={next} step={step} />
      </nav>
      <div className="space-y-6 px-4 py-5 sm:px-6">
        <div className="-mx-2 flex items-center justify-between text-sm lg:hidden">
          <BriefNavigation previous={previous} next={next} step={step} />
        </div>
        <header>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span className="font-mono text-muted">{problem.id}</span>
            {solved && (
              <span className="inline-flex animate-award items-center gap-1 rounded-full bg-success-tint px-2.5 py-0.5 font-semibold text-success">
                <CircleCheck aria-hidden="true" className="size-4" /> Solved
              </span>
            )}
          </p>
          <h1 className="mt-1.5 text-[1.7rem] font-extrabold">{problem.title}</h1>
          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted">
            <DifficultyTag difficulty={problem.difficulty} />
            <span className="font-mono font-semibold text-gold-deep">{xpFor(problem)} XP</span>
            <span>about {problem.minutes} min</span>
            <span>
              {isChallenge(problem.id) ? 'Big challenge' : MODE_LABEL[problem.mode]}, {LANGUAGE_LABEL[problem.language]}
            </span>
          </p>
        </header>
        <Prose text={problem.statement} />
        <div className="grid gap-5 rounded-card bg-paper p-4 sm:p-5">
          <Part title="Input">
            <p>
              <Inline text={problem.inputFormat} />
            </p>
          </Part>
          <Part title="Output">
            <p>
              <Inline text={problem.outputFormat} />
            </p>
            {(problem.mode === 'program' || problem.mode === 'bugfix') && (
              <p className="mt-1 text-sm text-muted">
                Print only this. A prompt such as "Enter a number:" counts as wrong output.
              </p>
            )}
          </Part>
          {problem.constraints.length > 0 && (
            <Part title="Rules">
              <ul className="list-disc space-y-1 pl-5 marker:text-brand">
                {problem.constraints.map((rule) => (
                  <li key={rule}>
                    <Inline text={rule} />
                  </li>
                ))}
              </ul>
            </Part>
          )}
        </div>
        {problem.samples.map((sample, i) => (
          <Part key={sample.input} title={problem.samples.length > 1 ? `Sample ${i + 1}` : 'Sample'}>
            <div className={`grid gap-3 ${sample.input ? 'sm:grid-cols-2' : ''}`}>
              {sample.input && <Output label="Input" text={sample.input} />}
              <Output label="Output" text={sample.output} />
            </div>
          </Part>
        ))}
        {problem.milestones.length > 0 && (
          <Part title="Suggested steps">
            <ol className="list-decimal space-y-1.5 pl-5 marker:font-semibold marker:text-brand">
              {problem.milestones.map((milestone) => (
                <li key={milestone}>
                  <Inline text={milestone} />
                </li>
              ))}
            </ol>
          </Part>
        )}
        {problem.rubric.length > 0 && (
          <Part title="How it is marked">
            <p>You earn all 300 XP when every part passes. Until then, the result shows how each part went.</p>
            <dl className="mt-2 divide-y divide-line border-y border-line">
              {problem.rubric.map((part) => (
                <div key={part.title} className="flex justify-between gap-4 py-2">
                  <dt>{part.title}</dt>
                  <dd className="font-mono">{part.points}</dd>
                </div>
              ))}
            </dl>
          </Part>
        )}
        <Hints hints={problem.hints} />
        {revisiting && <Explanation problemId={problem.id} />}
        <div className="border-t border-line pt-4 text-sm text-muted">
          <Link
            to={`/learning/${problem.topic.slug}`}
            className="inline-flex min-h-10 items-center gap-2 font-semibold text-brand hover:underline"
          >
            <BookOpen aria-hidden="true" className="size-4" /> Lesson: {problem.topic.name}
          </Link>
          <p>Based on {problem.sources.map(describeSource).join('; ')}.</p>
        </div>
      </div>
    </section>
  )
}

function BriefNavigation({
  previous,
  next,
  step,
}: {
  previous: ProblemSummary | undefined
  next: ProblemSummary | undefined
  step: string
}) {
  return (
    <>
      <Link
        to="/playground"
        className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 font-semibold transition hover:bg-sunken hover:text-brand"
      >
        <ChevronLeft aria-hidden="true" className="size-4" /> All problems
      </Link>
      <span className="flex gap-1">
        {previous && (
          <Link to={`/playground/${previous.id}`} aria-label={`Previous: ${previous.title}`} title={previous.title} className={step}>
            <ArrowLeft aria-hidden="true" className="size-4.5" />
          </Link>
        )}
        {next && (
          <Link to={`/playground/${next.id}`} aria-label={`Next: ${next.title}`} title={next.title} className={step}>
            <ArrowRight aria-hidden="true" className="size-4.5" />
          </Link>
        )}
      </span>
    </>
  )
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-1.5 text-base font-bold">{title}</h2>
      {children}
    </section>
  )
}

function Explanation({ problemId }: { problemId: string }) {
  const { progress } = useServices()
  const [state, setState] = useState<{ text: string | null; error: string | null; busy: boolean }>({
    text: null,
    error: null,
    busy: false,
  })
  async function show() {
    setState({ text: null, error: null, busy: true })
    try {
      setState({ text: await progress.explanation(problemId), error: null, busy: false })
    } catch (error) {
      setState({ text: null, error: describeError(error), busy: false })
    }
  }
  return (
    <Part title="How it works">
      {state.text ? (
        <Prose text={state.text} className="animate-rise" />
      ) : (
        <button
          type="button"
          onClick={() => void show()}
          disabled={state.busy}
          className="min-h-11 font-semibold text-brand underline underline-offset-4"
        >
          Show the explanation
        </button>
      )}
      <p role="alert" className="text-danger">
        {state.error}
      </p>
    </Part>
  )
}

function Hints({ hints }: { hints: string[] }) {
  const [shown, setShown] = useState(0)
  return (
    <Part title="Hints">
      <ol aria-live="polite" className="space-y-2">
        {hints.slice(0, shown).map((hint, i) => (
          <li key={hint} className="flex animate-rise gap-3 rounded-control bg-gold-tint px-4 py-3">
            <span aria-hidden="true" className="font-display font-bold text-gold-deep">
              {i + 1}
            </span>
            <span>
              <Inline text={hint} />
            </span>
          </li>
        ))}
      </ol>
      {shown < hints.length ? (
        <button
          type="button"
          onClick={() => setShown(shown + 1)}
          className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-control border border-dashed border-line-strong px-4 font-semibold transition hover:border-gold-deep hover:bg-gold-tint"
        >
          <Lightbulb aria-hidden="true" className="size-4.5 text-gold-deep" />
          {shown === 0 ? 'Show a hint' : 'Show a stronger hint'} ({shown + 1} of {hints.length})
        </button>
      ) : (
        <p className="mt-3 text-sm text-muted">That's every hint for this problem.</p>
      )}
    </Part>
  )
}
