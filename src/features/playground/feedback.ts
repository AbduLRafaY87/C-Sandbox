import { normalizeOutput } from '../../../supabase/functions/_shared/grading'
import type { Failure, RunResult, SubmitResult } from './judge'
import type { Sample } from './problems'
import type { Activity } from './ResultPanel'

export interface Feedback {
  tone: 'success' | 'problem' | 'neutral'
  title: string
  advice?: string
}

const FAILURES: Record<Failure, Feedback> = {
  compile_error: {
    tone: 'problem',
    title: "Your code didn't compile",
    advice: 'Fix the first error in the list, then run again. One mistake often causes several messages.',
  },
  runtime_error: { tone: 'problem', title: 'Your program stopped with an error' },
  time_limit: {
    tone: 'problem',
    title: 'Your program ran for too long',
    advice: 'Check that every loop can end: does its condition eventually become false?',
  },
  memory_limit: {
    tone: 'problem',
    title: 'Your program used too much memory',
    advice: 'Look for memory allocated again and again inside a loop, or an array that is far larger than it needs to be.',
  },
  output_limit: {
    tone: 'problem',
    title: 'Your program printed too much',
    advice: 'A loop that prints is probably never ending.',
  },
}

const CRASHES: Record<number, Feedback> = {
  8: { tone: 'problem', title: 'Your program divided by zero', advice: 'Check the value before you use / or % with it.' },
  6: { tone: 'problem', title: 'Your program stopped itself', advice: 'This often follows freeing the same memory twice, or writing past the end of it.' },
  11: {
    tone: 'problem',
    title: "Your program used memory it shouldn't",
    advice: 'Common causes are a missing & in scanf, an index outside the array, or recursion that never reaches its base case.',
  },
}

export function describeRun(result: RunResult, sample: Sample | undefined): Feedback {
  if (result.outcome === 'runtime_error') {
    const crash = result.signal === null ? undefined : CRASHES[result.signal]
    if (crash) return crash
    if (result.signal === null && result.exitCode !== null)
      return {
        tone: 'problem',
        title: `Your program ended with exit code ${result.exitCode}`,
        advice: 'A program that finishes normally should end main with return 0.',
      }
  }
  if (result.outcome !== 'ok') return FAILURES[result.outcome]
  if (!sample) return { tone: 'neutral', title: 'Your program finished' }
  return normalizeOutput(result.stdout) === normalizeOutput(sample.output)
    ? { tone: 'success', title: 'Your output matches the sample', advice: 'Submit it to check it against the hidden tests.' }
    : { tone: 'problem', title: "Your output doesn't match the sample yet", advice: 'Compare them line by line, including spelling and spaces.' }
}

export function describeSubmit({ verdict, passed, total, unit }: SubmitResult): Feedback {
  const count = `${passed} of ${total} ${unit}`
  if (verdict === 'accepted')
    return { tone: 'success', title: unit === 'lines' ? 'Correct: every line matches' : `Accepted: ${passed === 1 ? 'the hidden test passed' : `all ${total} hidden tests passed`}` }
  if (verdict === 'compile_error') return FAILURES.compile_error
  if (verdict !== 'wrong_answer') {
    const failure = FAILURES[verdict]
    return { ...failure, title: `${failure.title} on a hidden test (${count} passed)` }
  }
  if (unit === 'lines')
    return { tone: 'problem', title: `${count} match`, advice: 'Check the order of operations and the number of decimal places.' }
  return passed * 2 >= total
    ? { tone: 'problem', title: `You're close: ${count} passed`, advice: 'Re-check your boundary cases, such as the smallest and largest values allowed.' }
    : { tone: 'problem', title: `Not yet: ${count} passed`, advice: 'Run the sample first and compare your output exactly, including spelling and spaces.' }
}

/** The latest result as plain text for the AI tutor. It holds only what is already on the student's screen. */
export function describeForTutor(activity: Activity): string {
  const clip = (text: string) => text.slice(0, 2000)
  if (activity.kind === 'ran') {
    const { result } = activity
    return [
      `Run with the student's own input: ${describeRun(result, activity.sample).title}`,
      result.compilerOutput && `Compiler output:\n${clip(result.compilerOutput)}`,
      result.outcome !== 'compile_error' && `Program output:\n${clip(result.stdout) || '(nothing)'}`,
      result.stderr && `Error output:\n${clip(result.stderr)}`,
    ]
      .filter(Boolean)
      .join('\n')
  }
  if (activity.kind === 'graded') {
    const { result } = activity
    return [
      `Submitted for grading: ${describeSubmit(result).title}`,
      result.compilerOutput && `Compiler output:\n${clip(result.compilerOutput)}`,
    ]
      .filter(Boolean)
      .join('\n')
  }
  return ''
}
