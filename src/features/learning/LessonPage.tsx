import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, CircleCheck, Play } from 'lucide-react'
import { useCallback, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { useServices } from '@/app/services'
import { buttonClass } from '@/components/Button'
import { CodeBlock } from '@/components/CodeBlock'
import { LoadStatus } from '@/components/LoadStatus'
import { PageTitle } from '@/components/PageTitle'
import { ProgressBar } from '@/components/Progress'
import { Inline, Prose } from '@/components/Prose'
import { useAssistantPage } from '@/features/ai-assistant/assistant-context'
import { DifficultyTag } from '@/features/playground/DifficultyTag'
import type { Difficulty } from '@/features/playground/problems'
import { statusOf, type Progress } from '@/features/playground/progress'
import { describeSource } from '@/lib/sources'
import { useLoad } from '@/lib/use-load'
import { CheckQuestion } from './CheckQuestion'
import { completionOf, COMPLETION_LABEL, type Lesson, type PracticeLink, type Topic } from './learning'
import { StatusTag } from './StatusTag'

export function LessonPage() {
  const { slug = '' } = useParams()
  const { learning, progress } = useServices()
  const load = useCallback(
    () => Promise.all([learning.lesson(slug), learning.labs(), learning.practice(slug), progress.load()]),
    [learning, progress, slug],
  )
  const [state, retry] = useLoad(load)

  if (state.status !== 'ready')
    return (
      <LoadStatus
        label="Loading the lesson…"
        message={state.status === 'error' ? state.message : undefined}
        onRetry={retry}
      />
    )
  const [lesson, labs, practice, mine] = state.data
  const topics = labs.flatMap((lab) => lab.topics)
  const index = topics.findIndex((t) => t.slug === slug)
  const topic = topics[index]
  if (!lesson || !topic)
    return (
      <div className="mx-auto max-w-xl py-16 text-center">
        <h1 className="text-3xl font-extrabold">There's no lesson here</h1>
        <p className="mt-2 text-muted">The address may be wrong, or the topic has a new name.</p>
        <Link to="/learning" className={buttonClass('primary', 'mt-6')}>
          See all topics
        </Link>
      </div>
    )
  return (
    <div key={slug} className="mx-auto max-w-3xl xl:grid xl:max-w-none xl:grid-cols-[14rem_minmax(0,46rem)] xl:gap-16">
      <PageTitle>{topic.name}</PageTitle>
      <Contents topic={topic} runnable={lesson.exampleOutput !== null} />
      <article className="min-w-0">
        <header>
          <Link
            to="/learning"
            className="-ml-1 inline-flex min-h-11 items-center gap-1 font-semibold transition-colors hover:text-brand xl:hidden"
          >
            <ChevronLeft aria-hidden="true" className="size-4" /> All topics
          </Link>
          <h1 className="text-4xl font-extrabold sm:text-5xl">{topic.name}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-muted">
            <span className="font-semibold text-ink">{COMPLETION_LABEL[completionOf(topic)]}</span>
            {(topic.status === 'practice' || topic.status === 'strong') && <StatusTag status={topic.status} />}
            <span>
              {topic.solved} of {topic.total} problems solved
            </span>
            <span>about {lesson.minutes} minutes</span>
          </div>
        </header>
        <LessonBody lesson={lesson} topicName={topic.name} />
        <Practice practice={practice} progress={mine} />
        <footer className="mt-14">
          <p className="text-sm text-muted">Based on {topic.sources.map(describeSource).join('; ')}.</p>
          <nav aria-label="Lessons" className="mt-5 grid gap-3.5 sm:grid-cols-2">
            <Neighbour topic={topics[index - 1]} direction="Previous" />
            <Neighbour topic={topics[index + 1]} direction="Next" />
          </nav>
        </footer>
      </article>
    </div>
  )
}

/** Stays beside the lesson on wide screens, so a student revising one part can jump straight to it. */
function Contents({ topic, runnable }: { topic: Topic; runnable: boolean }) {
  const parts = [
    ['idea', 'The idea'],
    ['syntax', runnable ? 'Syntax' : 'The pattern'],
    ['example', 'Worked example'],
    ['mistakes', 'Common mistakes'],
    ['check', 'Quick check'],
    ['practice', 'Practise it'],
  ]
  return (
    <div className="hidden xl:block">
      <div className="sticky top-24">
        <Link
          to="/learning"
          className="inline-flex min-h-11 items-center gap-1 font-semibold transition-colors hover:text-brand"
        >
          <ChevronLeft aria-hidden="true" className="size-4" /> All topics
        </Link>
        <nav aria-label="In this lesson" className="mt-3 border-l-2 border-line">
          {parts.map(([id, label]) => (
            <a
              key={id}
              href={`#${id}`}
              className="-ml-0.5 flex min-h-9 items-center border-l-2 border-transparent pl-4 text-[0.95rem] text-muted transition-colors hover:border-brand hover:text-ink"
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="mt-7">
          <p className="mb-2 text-sm text-muted">
            {topic.solved} of {topic.total} solved
          </p>
          <ProgressBar value={topic.solved} max={topic.total} label="Problems solved in this topic" />
        </div>
      </div>
    </div>
  )
}

function Neighbour({ topic, direction }: { topic: Topic | undefined; direction: 'Previous' | 'Next' }) {
  if (!topic) return <span className="hidden sm:block" />
  const next = direction === 'Next'
  const Icon = next ? ArrowRight : ArrowLeft
  return (
    <Link
      to={`/learning/${topic.slug}`}
      className={`card-link group flex items-center justify-between gap-4 p-5 ${next ? '' : 'flex-row-reverse text-right'}`}
    >
      <span>
        <span className="block text-sm text-muted">
          {direction} lesson<span className="sr-only">:</span>
        </span>{' '}
        <span className="block font-display text-lg leading-snug font-bold group-hover:text-brand">{topic.name}</span>
      </span>
      <Icon
        aria-hidden="true"
        className={`size-5 shrink-0 text-brand transition-transform ${next ? 'group-hover:translate-x-1' : 'group-hover:-translate-x-1'}`}
      />
    </Link>
  )
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="mt-14">
      <h2 className="mb-4 text-2xl font-extrabold">{title}</h2>
      {children}
    </section>
  )
}

const NOTHING = () => ({ source: '', result: '' })

function LessonBody({ lesson, topicName }: { lesson: Lesson; topicName: string }) {
  useAssistantPage({ title: `Lesson: ${topicName}`, topic: topicName, hasCode: false, read: NOTHING })
  const runnable = lesson.exampleOutput !== null
  return (
    <>
      <section className="mt-8 rounded-card bg-brand-tint p-5 sm:p-6">
        <h2 className="text-lg font-bold">By the end, you should be able to</h2>
        <ul className="mt-3 space-y-2">
          {lesson.objectives.map((objective) => (
            <li key={objective} className="flex gap-2.5">
              <Check aria-hidden="true" className="mt-1 size-4.5 shrink-0 text-brand" />
              <span>
                <Inline text={objective} />
              </span>
            </li>
          ))}
        </ul>
      </section>
      <Section id="idea" title="The idea">
        <Prose text={lesson.explanation} />
      </Section>
      <Section id="syntax" title={runnable ? 'Syntax' : 'The pattern'}>
        <CodeBlock code={lesson.syntax} plain={!runnable} copy={runnable} />
      </Section>
      <Section id="example" title="Worked example">
        <CodeBlock code={lesson.exampleCode} plain={!runnable} copy={runnable} />
        {runnable && (
          <>
            <div className={`mt-4 grid gap-4 ${lesson.exampleInput ? 'sm:grid-cols-2' : ''}`}>
              {lesson.exampleInput && (
                <div className="min-w-0">
                  <h3 className="mb-1.5 text-sm font-semibold">Input</h3>
                  <CodeBlock code={lesson.exampleInput} plain />
                </div>
              )}
              <div className="min-w-0">
                <h3 className="mb-1.5 text-sm font-semibold">Output</h3>
                <CodeBlock code={lesson.exampleOutput ?? ''} plain />
              </div>
            </div>
            <Link to={`/playground/scratch?lesson=${lesson.slug}`} className={buttonClass('primary', 'mt-5')}>
              <Play aria-hidden="true" className="size-4" /> Try it yourself
            </Link>
          </>
        )}
        <h3 className="mt-10 mb-4 text-xl font-bold">Step by step</h3>
        <ol className="max-w-prose">
          {lesson.steps.map((step, i) => (
            <li key={step} className="group/step relative flex gap-4 pb-5 last:pb-0">
              <span
                aria-hidden="true"
                className="absolute top-8 bottom-0 left-[0.97rem] w-0.5 bg-line group-last/step:hidden"
              />
              <span
                aria-hidden="true"
                className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-tint font-display text-sm font-extrabold text-brand"
              >
                {i + 1}
              </span>
              <span className="min-w-0 pt-0.5">
                <Inline text={step} />
              </span>
            </li>
          ))}
        </ol>
      </Section>
      <Section id="mistakes" title="Common mistakes">
        <dl className="card divide-y divide-line px-5 sm:px-6">
          {lesson.mistakes.map(({ title, text }) => (
            <div key={title} className="gap-x-6 py-4 sm:grid sm:grid-cols-[13rem_1fr]">
              <dt className="font-semibold">{title}</dt>
              <dd>
                <Inline text={text} />
              </dd>
            </div>
          ))}
        </dl>
      </Section>
      <Section id="check" title="Quick check">
        <p className="-mt-2 mb-5 text-muted">Just for you. These answers aren't saved and don't affect your XP.</p>
        <div className="space-y-4">
          {lesson.checks.map((check, i) => (
            <CheckQuestion key={check.question} check={check} number={i + 1} />
          ))}
        </div>
      </Section>
    </>
  )
}

function Practice({ practice, progress }: { practice: PracticeLink[]; progress: Progress }) {
  return (
    <Section id="practice" title="Practise it">
      <ul className="card divide-y divide-line overflow-hidden">
        {practice.map((problem) => {
          const solved = statusOf(progress, problem.id) === 'solved'
          return (
            <li key={problem.id}>
              <Link
                to={`/playground/${problem.id}`}
                className="group flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-paper"
              >
                <span className="font-mono text-sm text-muted">{problem.id}</span>
                <span className="min-w-0 flex-1 font-semibold group-hover:text-brand">{problem.title}</span>
                {solved ? (
                  <span className="flex items-center gap-1.5 text-sm font-medium text-success">
                    <CircleCheck aria-hidden="true" className="size-4" /> Solved
                  </span>
                ) : (
                  <DifficultyTag difficulty={problem.difficulty as Difficulty} />
                )}
                <ChevronRight
                  aria-hidden="true"
                  className="hidden size-4 text-muted transition-transform group-hover:translate-x-0.5 sm:block"
                />
              </Link>
            </li>
          )
        })}
      </ul>
    </Section>
  )
}
