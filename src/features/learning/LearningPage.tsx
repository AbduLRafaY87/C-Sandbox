import { ArrowRight, Circle, CircleCheck, CircleDot } from 'lucide-react'
import { useCallback } from 'react'
import { Link } from 'react-router'
import { useServices } from '@/app/services'
import { buttonClass } from '@/components/Button'
import { LoadStatus } from '@/components/LoadStatus'
import { Notice } from '@/components/Notice'
import { PageTitle } from '@/components/PageTitle'
import { ProgressBar } from '@/components/Progress'
import { useLoad } from '@/lib/use-load'
import { completionOf, COMPLETION_LABEL, type Completion, type Lab, type Topic } from './learning'
import { recommend } from './recommend'
import { StatusTag } from './StatusTag'

export function LearningPage() {
  const { learning } = useServices()
  const load = useCallback(() => learning.labs(), [learning])
  const [state, retry] = useLoad(load)

  return (
    <>
      <PageTitle>Learning</PageTitle>
      <h1 className="text-4xl font-extrabold">Your course, topic by topic</h1>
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
          <Overview topics={state.data.flatMap((lab) => lab.topics)} />
          <div className="mt-12">
            {state.data.map((lab) => (
              <LabSection key={lab.number} lab={lab} />
            ))}
          </div>
        </>
      )}
    </>
  )
}

const COMPLETION: Record<Completion, { icon: typeof Circle; className: string; bar: string }> = {
  completed: { icon: CircleCheck, className: 'text-success', bar: 'bg-success' },
  progress: { icon: CircleDot, className: 'text-info', bar: 'bg-info' },
  new: { icon: Circle, className: 'text-muted', bar: 'bg-line' },
}

function Overview({ topics }: { topics: Topic[] }) {
  const suggestion = recommend(topics)
  const counts = (Object.keys(COMPLETION) as Completion[]).map((name) => ({
    name,
    count: topics.filter((topic) => completionOf(topic) === name).length,
  }))
  return (
    <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <section
        aria-labelledby="suggestion"
        className="flex flex-col items-start justify-center rounded-panel bg-linear-to-br from-brand to-brand-deep p-7 text-white sm:p-9"
      >
        {suggestion ? (
          <>
            <p>Suggested for you</p>
            <h2 id="suggestion" className="mt-1.5 text-3xl font-extrabold">
              {suggestion.topic.name}
            </h2>
            <p className="mt-2 max-w-prose">{suggestion.reason}</p>
            <Link to={`/learning/${suggestion.topic.slug}`} className={buttonClass('light', 'group mt-6')}>
              Open the lesson
              <ArrowRight aria-hidden="true" className="size-4.5 transition-transform group-hover:translate-x-1" />
            </Link>
          </>
        ) : (
          <h2 id="suggestion" className="text-3xl font-extrabold">
            Every topic looks strong. Try a big challenge next.
          </h2>
        )}
      </section>
      <section aria-labelledby="overview" className="card rounded-panel! p-7">
        <h2 id="overview" className="text-lg font-bold">
          {topics.length} topics
        </h2>
        <div aria-hidden="true" className="mt-4 flex h-3 gap-1">
          {counts.map(
            ({ name, count }) =>
              count > 0 && (
                <span
                  key={name}
                  className={`origin-left animate-grow-x rounded-full ${COMPLETION[name].bar}`}
                  style={{ flexGrow: count }}
                />
              ),
          )}
        </div>
        <dl className="mt-5 space-y-2.5">
          {counts.map(({ name, count }) => {
            const { icon: Icon, className } = COMPLETION[name]
            return (
              <div key={name} className="flex items-center justify-between gap-4">
                <dt className="flex items-center gap-2">
                  <Icon aria-hidden="true" className={`size-4.5 ${className}`} /> {COMPLETION_LABEL[name]}
                </dt>
                <dd className="font-display text-xl font-extrabold">{count}</dd>
              </div>
            )
          })}
        </dl>
      </section>
    </div>
  )
}

function LabSection({ lab }: { lab: Lab }) {
  const done = lab.topics.every((topic) => completionOf(topic) === 'completed')
  return (
    <section
      aria-labelledby={`lab-${lab.number}`}
      className="group/lab relative grid gap-x-10 gap-y-5 pb-12 pl-13 sm:pl-16 xl:grid-cols-[15rem_minmax(0,1fr)]"
    >
      {/* The line joins the labs into one path through the course. */}
      <span
        aria-hidden="true"
        className="absolute top-11 bottom-0 left-[1.19rem] w-0.5 bg-line group-last/lab:hidden sm:left-[1.3rem]"
      />
      <span
        aria-hidden="true"
        className={`absolute top-0 left-0 grid size-10 place-items-center rounded-full font-display font-extrabold sm:size-11 ${
          done ? 'bg-success text-white' : 'border-2 border-brand bg-paper text-brand'
        }`}
      >
        {done ? <CircleCheck className="size-5" /> : lab.number}
      </span>
      <h2 id={`lab-${lab.number}`} className="pt-1 text-xl font-bold xl:pt-2">
        <span className="block text-sm font-semibold tracking-normal text-brand">Lab {lab.number}</span> {lab.title}
      </h2>
      <ul className="grid gap-3.5 sm:grid-cols-2">
        {lab.topics.map((topic) => (
          <TopicCard key={topic.slug} topic={topic} />
        ))}
      </ul>
    </section>
  )
}

function TopicCard({ topic }: { topic: Topic }) {
  const completion = completionOf(topic)
  const { icon: Icon, className } = COMPLETION[completion]
  return (
    <li className="grid sm:only:col-span-2">
      <Link to={`/learning/${topic.slug}`} className="card-link group flex flex-col p-5">
        <span className="flex items-center justify-between gap-3 text-sm">
          <span className={`flex items-center gap-1.5 font-medium ${className}`}>
            <Icon aria-hidden="true" className="size-4.5" /> {COMPLETION_LABEL[completion]}
          </span>
          {/* Only where it adds something to the words on the left. */}
          {(topic.status === 'practice' || topic.status === 'strong') && <StatusTag status={topic.status} />}
        </span>
        <span className="mt-3 block font-display text-lg leading-snug font-bold transition-colors group-hover:text-brand">
          {topic.name}
        </span>
        <span className="mt-1 mb-5 block text-[0.95rem] text-muted">{topic.summary}</span>
        <span className="mt-auto flex items-center gap-3 text-sm text-muted">
          <ProgressBar
            value={topic.solved}
            max={topic.total}
            label={`${topic.name}, problems solved`}
            tone={completion === 'completed' ? 'success' : 'brand'}
            className="flex-1"
          />
          <span className="whitespace-nowrap">
            {topic.solved} of {topic.total} solved
          </span>
        </span>
      </Link>
    </li>
  )
}
