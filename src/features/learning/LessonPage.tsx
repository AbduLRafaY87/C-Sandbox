import { ArrowLeft, ArrowRight, CircleAlert, CircleCheck, Play } from 'lucide-react'
import { useCallback, useId, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { useServices } from '@/app/services'
import { LoadStatus } from '@/components/LoadStatus'
import { PageTitle } from '@/components/PageTitle'
import { CodeBlock } from '@/components/CodeBlock'
import { Inline, Prose } from '@/components/Prose'
import { useAssistantPage } from '@/features/ai-assistant/assistant-context'
import { DIFFICULTY_LABEL, type Difficulty } from '@/features/playground/problems'
import { statusOf, type Progress } from '@/features/playground/progress'
import { describeSource } from '@/lib/sources'
import { useLoad } from '@/lib/use-load'
import type { Check, Lesson, PracticeLink, Topic } from './learning'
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
      <>
        <h1 className="text-3xl font-bold">There's no lesson here</h1>
        <p className="mt-2">
          <Link to="/learning" className="font-semibold text-brand underline">
            See all topics
          </Link>
        </p>
      </>
    )
  return (
    <article key={slug} className="mx-auto max-w-3xl">
      <PageTitle>{topic.name}</PageTitle>
      <Link to="/learning" className="inline-flex min-h-11 items-center font-semibold hover:text-brand">
        All topics
      </Link>
      <header className="mt-2">
        <h1 className="text-4xl font-bold tracking-tight">{topic.name}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-muted">
          <StatusTag status={topic.status} />
          <span>
            {topic.solved} of {topic.total} problems solved
          </span>
          <span>about {lesson.minutes} minutes</span>
        </div>
      </header>
      <LessonBody lesson={lesson} topicName={topic.name} />
      <Practice practice={practice} progress={mine} />
      <footer className="mt-12 border-t border-line pt-5">
        <p className="text-sm text-muted">Based on {topic.sources.map(describeSource).join('; ')}.</p>
        <nav aria-label="Lessons" className="mt-5 flex flex-wrap justify-between gap-x-6 gap-y-2">
          <Neighbour topic={topics[index - 1]} direction="Previous" />
          <Neighbour topic={topics[index + 1]} direction="Next" />
        </nav>
      </footer>
    </article>
  )
}

function Neighbour({ topic, direction }: { topic: Topic | undefined; direction: 'Previous' | 'Next' }) {
  if (!topic) return <span />
  return (
    <Link to={`/learning/${topic.slug}`} className="inline-flex min-h-11 items-center gap-2 font-semibold hover:text-brand">
      {direction === 'Previous' && <ArrowLeft aria-hidden="true" className="size-4" />}
      <span className="sr-only">{direction} lesson:</span> {topic.name}
      {direction === 'Next' && <ArrowRight aria-hidden="true" className="size-4" />}
    </Link>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-11">
      <h2 className="mb-3 text-2xl font-bold">{title}</h2>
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
      <section className="mt-8 border-l-4 border-brand pl-5">
        <h2 className="text-lg font-bold">By the end, you should be able to</h2>
        <ul className="mt-1.5 space-y-1">
          {lesson.objectives.map((objective) => (
            <li key={objective}>
              <Inline text={objective} />
            </li>
          ))}
        </ul>
      </section>
      <Section title="The idea">
        <Prose text={lesson.explanation} />
      </Section>
      <Section title={runnable ? 'Syntax' : 'The pattern'}>
        <CodeBlock code={lesson.syntax} />
      </Section>
      <Section title="Worked example">
        <CodeBlock code={lesson.exampleCode} />
        {runnable && (
          <>
            <div className={`mt-4 grid gap-4 ${lesson.exampleInput ? 'sm:grid-cols-2' : ''}`}>
              {lesson.exampleInput && (
                <div className="min-w-0">
                  <h3 className="mb-1 text-sm font-semibold">Input</h3>
                  <CodeBlock code={lesson.exampleInput} />
                </div>
              )}
              <div className="min-w-0">
                <h3 className="mb-1 text-sm font-semibold">Output</h3>
                <CodeBlock code={lesson.exampleOutput ?? ''} />
              </div>
            </div>
            <Link
              to={`/playground/scratch?lesson=${lesson.slug}`}
              className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg border border-line-strong bg-surface px-5 font-semibold hover:border-brand hover:text-brand"
            >
              <Play aria-hidden="true" className="size-4" /> Try it yourself
            </Link>
          </>
        )}
        <h3 className="mt-8 mb-2 text-xl font-bold">Step by step</h3>
        <ol className="max-w-prose list-decimal space-y-2 pl-5 marker:font-semibold marker:text-brand">
          {lesson.steps.map((step) => (
            <li key={step}>
              <Inline text={step} />
            </li>
          ))}
        </ol>
      </Section>
      <Section title="Common mistakes">
        <dl className="divide-y divide-line border-y border-line">
          {lesson.mistakes.map(({ title, text }) => (
            <div key={title} className="gap-x-6 py-3.5 sm:grid sm:grid-cols-[13rem_1fr]">
              <dt className="font-semibold">{title}</dt>
              <dd>
                <Inline text={text} />
              </dd>
            </div>
          ))}
        </dl>
      </Section>
      <Section title="Quick check">
        <p className="mb-5 text-muted">Just for you. These answers aren't saved and don't affect your XP.</p>
        <div className="space-y-9">
          {lesson.checks.map((check) => (
            <CheckQuestion key={check.question} check={check} />
          ))}
        </div>
      </Section>
    </>
  )
}

// Short code such as "a[7]" or "malloc(20)" is easier to read in the code font.
const looksLikeCode = (text: string) => !text.includes('`') && /[[\]&;%=<>]|\w\(/.test(text)

function CheckQuestion({ check }: { check: Check }) {
  const name = useId()
  const [choice, setChoice] = useState<number | null>(null)
  const right = choice === check.answer
  return (
    <fieldset>
      <legend className="font-semibold">
        <Inline text={check.question} />
      </legend>
      <div className="mt-3 space-y-2">
        {check.options.map((option, i) => (
          <label
            key={option}
            className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border bg-surface px-4 py-2 ${
              choice === i ? (right ? 'border-success' : 'border-danger') : 'border-line-strong hover:border-brand'
            }`}
          >
            <input
              type="radio"
              name={name}
              checked={choice === i}
              onChange={() => setChoice(i)}
              className="size-4 shrink-0 accent-brand"
            />
            <span className={`min-w-0 break-words ${looksLikeCode(option) ? 'font-mono text-[0.95em]' : ''}`}>
              <Inline text={option} />
            </span>
          </label>
        ))}
      </div>
      <div role="status" className="mt-3 max-w-prose">
        {choice !== null &&
          (right ? (
            <p className="flex gap-2">
              <CircleCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-success" />
              <span>
                <strong className="text-success">Right.</strong> <Inline text={check.explanation} />
              </span>
            </p>
          ) : (
            <p className="flex gap-2">
              <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-danger" />
              <span>Not this one. Look at the question again and try another answer.</span>
            </p>
          ))}
      </div>
    </fieldset>
  )
}

function Practice({ practice, progress }: { practice: PracticeLink[]; progress: Progress }) {
  return (
    <Section title="Practise it">
      <ul className="divide-y divide-line border-y border-line-strong">
        {practice.map((problem) => {
          const solved = statusOf(progress, problem.id) === 'solved'
          return (
            <li key={problem.id}>
              <Link to={`/playground/${problem.id}`} className="group flex items-center gap-4 py-3">
                <span className="font-mono text-sm text-muted">{problem.id}</span>
                <span className="flex-1 font-semibold group-hover:text-brand">{problem.title}</span>
                <span className="flex items-center gap-1.5 text-sm text-muted">
                  {solved && <CircleCheck aria-hidden="true" className="size-4 text-success" />}
                  {solved ? 'Solved' : DIFFICULTY_LABEL[problem.difficulty as Difficulty]}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </Section>
  )
}
