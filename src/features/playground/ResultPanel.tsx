import { CircleAlert, CircleCheck, Star, Terminal } from 'lucide-react'
import type { ReactNode } from 'react'
import { Prose } from '@/components/Prose'
import { describeRun, describeSubmit, type Feedback } from './feedback'
import type { RunResult, SubmitResult } from './judge'
import type { Sample } from './problems'

export type Activity =
  | { kind: 'idle' }
  | { kind: 'busy'; action: 'run' | 'submit' }
  | { kind: 'failed'; message: string }
  | { kind: 'ran'; result: RunResult; sample: Sample | undefined }
  | { kind: 'graded'; result: SubmitResult }

const TONES = {
  success: { icon: CircleCheck, className: 'text-success' },
  problem: { icon: CircleAlert, className: 'text-danger' },
  neutral: { icon: Terminal, className: 'text-info' },
}

export function ResultPanel({ activity, idleText, next }: { activity: Activity; idleText: string; next?: ReactNode }) {
  switch (activity.kind) {
    case 'idle':
      return <p className="text-muted">{idleText}</p>
    case 'busy':
      return <p className="font-mono text-muted">{activity.action === 'run' ? 'Compiling and running…' : 'Checking your answer…'}</p>
    case 'failed':
      return <Headline feedback={{ tone: 'problem', title: activity.message }} />
    case 'ran':
      return <RunReport result={activity.result} sample={activity.sample} />
    case 'graded': {
      const { result } = activity
      return (
        <div className="space-y-4">
          <Headline feedback={describeSubmit(result)} />
          <Reward result={result} />
          {result.parts && <RubricReport parts={result.parts} />}
          {result.compilerOutput && <Output label="Compiler messages" text={result.compilerOutput} />}
          {result.editorial && (
            <section>
              <h3 className="mb-2 text-lg font-bold">How it works</h3>
              <Prose text={result.editorial} />
            </section>
          )}
          {result.verdict === 'accepted' && next}
        </div>
      )
    }
  }
}

function Reward({ result }: { result: SubmitResult }) {
  if (!result.saved)
    return <p className="max-w-prose font-medium">We couldn't save this result. Submit again to record it.</p>
  if (result.verdict !== 'accepted') return null
  if (!result.firstSolve) return <p className="text-muted">You had already solved this one, so it adds no more XP.</p>
  return (
    <p className="inline-flex animate-award items-center gap-2 rounded-lg border border-gold bg-gold-tint px-3.5 py-2 font-semibold">
      <Star aria-hidden="true" className="size-5 fill-gold text-gold" /> You earned {result.xpAwarded} XP
    </p>
  )
}

function RubricReport({ parts }: { parts: NonNullable<SubmitResult['parts']> }) {
  return (
    <table className="w-full max-w-prose text-left">
      <caption className="mb-1 text-left text-sm font-semibold">Results by part</caption>
      <tbody className="divide-y divide-line border-y border-line">
        {parts.map((part) => {
          const done = part.passed === part.total
          const Icon = done ? CircleCheck : CircleAlert
          return (
            <tr key={part.title}>
              <th scope="row" className="py-2 font-normal">
                <span className="flex items-center gap-2">
                  <Icon aria-hidden="true" className={`size-4 shrink-0 ${done ? 'text-success' : 'text-danger'}`} />
                  {part.title}
                </span>
              </th>
              <td className="py-2 text-right whitespace-nowrap">
                {part.passed} of {part.total} tests
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

function RunReport({ result, sample }: { result: RunResult; sample: Sample | undefined }) {
  const feedback = describeRun(result, sample)
  if (result.outcome === 'compile_error')
    return (
      <div className="space-y-4">
        <Headline feedback={feedback} />
        <Output label="Compiler messages" text={result.compilerOutput} />
      </div>
    )
  const mismatch = sample && result.outcome === 'ok' && feedback.tone === 'problem'
  return (
    <div className="space-y-4">
      <Headline feedback={feedback} />
      <div className={mismatch ? 'grid gap-4 sm:grid-cols-2' : undefined}>
        <Output label={mismatch ? 'Your output' : 'Output'} text={result.stdout} empty="Your program printed nothing." />
        {mismatch && <Output label="Expected" text={sample.output} />}
      </div>
      {result.clipped && <p className="text-sm text-muted">The output was long, so only the start is shown.</p>}
      {result.stderr && <Output label="Error output" text={result.stderr} />}
      {result.compilerOutput && <Output label="Compiler warnings" text={result.compilerOutput} />}
    </div>
  )
}

function Headline({ feedback }: { feedback: Feedback }) {
  const { icon: Icon, className } = TONES[feedback.tone]
  return (
    <div className="flex gap-2.5">
      <Icon aria-hidden="true" className={`mt-0.5 size-5 shrink-0 ${className}`} />
      <div>
        <p className={`font-semibold ${className}`}>{feedback.title}</p>
        {feedback.advice && <p className="max-w-prose">{feedback.advice}</p>}
      </div>
    </div>
  )
}

export function Output({ label, text, empty }: { label: string; text: string; empty?: string }) {
  return (
    <div className="min-w-0">
      <p className="mb-1 text-sm font-semibold">{label}</p>
      {text ? (
        <pre
          // Focusable so that keyboard users can scroll it.
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          className="max-h-72 overflow-auto rounded-lg bg-editor px-3.5 py-2.5 font-mono text-sm leading-relaxed text-editor-text"
        >
          {text}
        </pre>
      ) : (
        <p className="text-muted">{empty}</p>
      )}
    </div>
  )
}
