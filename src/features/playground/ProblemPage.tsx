import { ArrowLeft, ArrowRight, CircleCheck } from 'lucide-react'
import { useCallback, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { useServices } from '@/app/services'
import { LoadStatus } from '@/components/LoadStatus'
import { PageTitle } from '@/components/PageTitle'
import { Inline, Prose } from '@/components/Prose'
import { BADGES } from '@/features/competition/badges'
import { describeError } from '@/features/session/profile-service'
import { describeSource } from '@/lib/sources'
import { useLoad } from '@/lib/use-load'
import type { SubmitResult } from './judge'
import { DIFFICULTY_LABEL, LANGUAGE_LABEL, MODE_LABEL, type Problem, type ProblemSummary } from './problems'
import { isChallenge, statusOf } from './progress'
import { Output } from './ResultPanel'
import { Workspace } from './Workspace'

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
      <div className="p-6">
        <h1 className="text-3xl font-bold">There's no problem here yet</h1>
        <p className="mt-2">
          It may still be in progress.{' '}
          <Link to="/playground" className="font-semibold text-brand underline">
            See all problems
          </Link>
        </p>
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
    <div className="lg:grid lg:h-[calc(100dvh-4rem-1px)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <PageTitle>{`${problem.id} ${problem.title}`}</PageTitle>
      <Brief problem={problem} all={all} solved={solved} revisiting={solvedBefore} />
      <Workspace
        taskId={problem.id}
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
            <Link
              to={`/playground/${next.id}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand px-5 font-semibold text-white hover:bg-brand-deep"
            >
              Next: {next.title} <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          )}
          </>
        }
      />
    </div>
  )
}

function NewBadges({ slugs }: { slugs: string[] }) {
  const badges = slugs.flatMap((slug) => BADGES[slug] ?? [])
  if (badges.length === 0) return null
  return (
    <ul aria-label="New badges" className="mb-4 space-y-2">
      {badges.map(({ name, how, icon: Icon }) => (
        <li key={name} className="flex animate-award items-center gap-3">
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-gold bg-gold-tint text-brand-deep"
          >
            <Icon className="size-5" />
          </span>
          <span>
            <span className="block font-semibold">New badge: {name}</span>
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
  const step = 'inline-flex min-h-11 items-center gap-1 font-semibold hover:text-brand'

  return (
    <section aria-label="Problem" className="space-y-6 overflow-y-auto border-line px-4 py-5 sm:px-6 lg:border-r">
      <nav aria-label="Problems" className="mb-2 flex items-center justify-between gap-4 text-sm">
        <Link to="/playground" className={step}>
          All problems
        </Link>
        <span className="flex gap-5">
          {previous && (
            <Link to={`/playground/${previous.id}`} aria-label={`Previous: ${previous.title}`} className={step}>
              <ArrowLeft aria-hidden="true" className="size-4" /> Previous
            </Link>
          )}
          {next && (
            <Link to={`/playground/${next.id}`} aria-label={`Next: ${next.title}`} className={step}>
              Next <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          )}
        </span>
      </nav>
      <header>
        <h1 className="text-3xl font-bold tracking-tight">{problem.title}</h1>
        {solved && (
          <p className="mt-2 flex items-center gap-1.5 font-semibold text-success">
            <CircleCheck aria-hidden="true" className="size-5" /> Solved
          </p>
        )}
        <p className="mt-2 text-muted">
          <span className="font-mono">{problem.id}</span> · {isChallenge(problem.id) ? 'Big challenge' : MODE_LABEL[problem.mode]} in{' '}
          {LANGUAGE_LABEL[problem.language]} · {DIFFICULTY_LABEL[problem.difficulty]} · about {problem.minutes} minutes
        </p>
      </header>
      <Prose text={problem.statement} />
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
          <p className="mt-1.5 text-muted">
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
      {problem.samples.map((sample, i) => (
        <Part key={sample.input} title={problem.samples.length > 1 ? `Sample ${i + 1}` : 'Sample'}>
          <div className="space-y-3">
            {sample.input && <Output label="Input" text={sample.input} />}
            <Output label="Output" text={sample.output} />
          </div>
        </Part>
      ))}
      {problem.milestones.length > 0 && (
        <Part title="Suggested steps">
          <ol className="list-decimal space-y-1.5 pl-5 marker:font-semibold marker:text-brand">
            {problem.milestones.map((step) => (
              <li key={step}>
                <Inline text={step} />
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
      <p className="border-t border-line pt-4 text-sm text-muted">
        <Link to={`/learning/${problem.topic.slug}`} className="font-semibold text-brand underline">
          Lesson: {problem.topic.name}
        </Link>
        . Based on {problem.sources.map(describeSource).join('; ')}.
      </p>
    </section>
  )
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-1.5 text-lg font-bold">{title}</h2>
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
        <Prose text={state.text} />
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
      <ol aria-live="polite" className="list-decimal space-y-2 pl-5 marker:font-semibold marker:text-brand">
        {hints.slice(0, shown).map((hint) => (
          <li key={hint}>
            <Inline text={hint} />
          </li>
        ))}
      </ol>
      {shown < hints.length ? (
        <button
          type="button"
          onClick={() => setShown(shown + 1)}
          className="min-h-11 font-semibold text-brand underline underline-offset-4"
        >
          {shown === 0 ? 'Show a hint' : 'Show a stronger hint'} ({shown + 1} of {hints.length})
        </button>
      ) : (
        <p className="mt-3 text-sm text-muted">That's every hint for this problem.</p>
      )}
    </Part>
  )
}
