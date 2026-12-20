import { useEffect, useState } from 'react'
import { Button } from '@/components/Button'
import { Notice } from '@/components/Notice'
import { describeError } from '@/features/session/profile-service'
import { describeSource } from '@/lib/sources'
import type { Lab, LoadTopics } from './topics'

type State = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; labs: Lab[] }

export function LearningPage({ loadTopics }: { loadTopics: LoadTopics }) {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    loadTopics().then(
      (labs) => active && setState({ status: 'ready', labs }),
      (error: unknown) => active && setState({ status: 'error', message: describeError(error) }),
    )
    return () => {
      active = false
    }
  }, [loadTopics, attempt])

  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight">Your course, topic by topic</h1>
      <p className="mt-3 max-w-prose text-muted">
        Every topic below comes from your lab manuals, grouped by the lab that introduces it. Page numbers count from
        the first page of the PDF file. Written lessons are still being prepared.
      </p>
      <div className="mt-10">
        {state.status === 'loading' && <p role="status">Loading topics…</p>}
        {state.status === 'error' && (
          <Notice tone="error" title={state.message}>
            <Button
              variant="quiet"
              onClick={() => {
                setState({ status: 'loading' })
                setAttempt((n) => n + 1)
              }}
            >
              Try again
            </Button>
          </Notice>
        )}
        {state.status === 'ready' && state.labs.length === 0 && (
          <Notice title="No topics have been loaded yet.">
            <p>The site owner needs to load the curriculum data into the database.</p>
          </Notice>
        )}
        {state.status === 'ready' && state.labs.map((lab) => <LabSection key={lab.number} lab={lab} />)}
      </div>
    </>
  )
}

function LabSection({ lab }: { lab: Lab }) {
  return (
    <section
      aria-labelledby={`lab-${lab.number}`}
      className="grid gap-x-10 gap-y-4 border-t border-line-strong py-7 md:grid-cols-[14rem_1fr]"
    >
      <h2 id={`lab-${lab.number}`} className="text-xl font-bold">
        <span className="block text-brand">Lab {lab.number}</span> {lab.title}
      </h2>
      <ul className="divide-y divide-line">
        {lab.topics.map((topic) => (
          <li key={topic.slug} className="grid gap-x-6 gap-y-1 py-4 first:pt-0 last:pb-0 sm:grid-cols-[1fr_11rem]">
            <div>
              <h3 className="text-lg font-semibold">
                {topic.name}
                {topic.language === 'cpp' && (
                  <span className="ml-2 rounded bg-brand-tint px-1.5 py-0.5 align-middle font-mono text-xs text-brand-deep">
                    C++
                  </span>
                )}
              </h3>
              <p className="max-w-prose text-muted">{topic.summary}</p>
            </div>
            <ul aria-label="Manual pages" className="text-sm text-muted sm:text-right">
              {topic.source_refs.map((ref) => (
                <li key={ref}>{describeSource(ref)}</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  )
}
