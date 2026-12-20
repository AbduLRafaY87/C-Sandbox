import { useCallback } from 'react'
import { Link } from 'react-router'
import { useServices } from '@/app/services'
import { LoadStatus } from '@/components/LoadStatus'
import { Notice } from '@/components/Notice'
import { PageTitle } from '@/components/PageTitle'
import { useLoad } from '@/lib/use-load'
import type { Lab, Topic } from './learning'
import { recommend } from './recommend'
import { StatusTag } from './StatusTag'

export function LearningPage() {
  const { learning } = useServices()
  const load = useCallback(() => learning.labs(), [learning])
  const [state, retry] = useLoad(load)

  return (
    <>
      <PageTitle>Learning</PageTitle>
      <h1 className="text-4xl font-bold tracking-tight">Your course, topic by topic</h1>
      <p className="mt-3 max-w-prose text-muted">
        Each lesson has a short explanation, an example you can run, common mistakes and a quick check. They follow your
        lab manuals.
      </p>
      {state.status !== 'ready' ? (
        <div className="mt-10">
          <LoadStatus
            label="Loading topics…"
            message={state.status === 'error' ? state.message : undefined}
            onRetry={retry}
          />
        </div>
      ) : state.data.length === 0 ? (
        <div className="mt-10">
          <Notice title="No topics have been loaded yet.">
            <p>The site owner needs to load the curriculum data into the database.</p>
          </Notice>
        </div>
      ) : (
        <>
          <Suggestion topics={state.data.flatMap((lab) => lab.topics)} />
          {state.data.map((lab) => (
            <LabSection key={lab.number} lab={lab} />
          ))}
        </>
      )}
    </>
  )
}

function Suggestion({ topics }: { topics: Topic[] }) {
  const suggestion = recommend(topics)
  return (
    <section
      aria-labelledby="suggestion"
      className="my-9 flex flex-wrap items-center justify-between gap-x-10 gap-y-5 rounded-xl bg-brand p-6 text-white sm:p-7"
    >
      {suggestion ? (
        <>
          <div>
            <p>Suggested for you</p>
            <h2 id="suggestion" className="mt-1 text-2xl font-bold">
              {suggestion.topic.name}
            </h2>
            <p className="mt-1.5 max-w-prose">{suggestion.reason}</p>
          </div>
          <Link
            to={`/learning/${suggestion.topic.slug}`}
            className="inline-flex min-h-11 items-center rounded-lg bg-white px-5 font-semibold text-brand-deep hover:bg-brand-tint focus-visible:outline-white"
          >
            Open the lesson
          </Link>
        </>
      ) : (
        <h2 id="suggestion" className="text-2xl font-bold">
          Every topic looks strong. Try a big challenge next.
        </h2>
      )}
    </section>
  )
}

function LabSection({ lab }: { lab: Lab }) {
  return (
    <section
      aria-labelledby={`lab-${lab.number}`}
      className="grid gap-x-10 gap-y-3 border-t border-line-strong py-6 md:grid-cols-[14rem_1fr]"
    >
      <h2 id={`lab-${lab.number}`} className="text-xl font-bold">
        <span className="block text-brand">Lab {lab.number}</span> {lab.title}
      </h2>
      <ul className="divide-y divide-line">
        {lab.topics.map((topic) => (
          <li key={topic.slug}>
            <Link
              to={`/learning/${topic.slug}`}
              className="group grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[1fr_9rem]"
            >
              <span>
                <span className="block font-display text-lg font-semibold group-hover:text-brand">{topic.name}</span>
                <span className="block max-w-prose text-muted">{topic.summary}</span>
              </span>
              <span className="flex items-baseline gap-3 sm:flex-col sm:items-end sm:gap-1">
                <StatusTag status={topic.status} />
                <span className="text-sm text-muted">
                  {topic.solved} of {topic.total} solved
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
