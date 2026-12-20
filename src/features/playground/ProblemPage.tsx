import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useCallback, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { useServices } from '@/app/services'
import { LoadStatus } from '@/components/LoadStatus'
import { Inline, Prose } from '@/components/Prose'
import { describeSource } from '@/lib/sources'
import { useLoad } from '@/lib/use-load'
import { DIFFICULTY_LABEL, LANGUAGE_LABEL, MODE_LABEL, type Problem, type ProblemSummary } from './problems'
import { Output } from './ResultPanel'
import { Workspace } from './Workspace'

export function ProblemPage() {
  const { id = '' } = useParams()
  const { problems } = useServices()
  const load = useCallback(() => Promise.all([problems.get(id), problems.list()]), [problems, id])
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

  const [problem, all] = state.data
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

  return (
    <div key={problem.id} className="lg:grid lg:h-[calc(100dvh-4rem-1px)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <Brief problem={problem} all={all} />
      <Workspace
        taskId={problem.id}
        problemId={problem.id}
        mode={problem.mode}
        language={problem.language}
        starterCode={problem.starterCode}
        samples={problem.samples}
      />
    </div>
  )
}

function Brief({ problem, all }: { problem: Problem; all: ProblemSummary[] }) {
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
        <p className="mt-2 text-muted">
          <span className="font-mono">{problem.id}</span> · {MODE_LABEL[problem.mode]} in{' '}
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
      <Hints hints={problem.hints} />
      <p className="border-t border-line pt-4 text-sm text-muted">
        {problem.topic.name}. Based on {problem.sources.map(describeSource).join('; ')}.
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
