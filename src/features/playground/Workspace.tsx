import { Play, RotateCcw, Send } from 'lucide-react'
import { lazy, Suspense, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { useServices } from '@/app/services'
import { Button } from '@/components/Button'
import { useAssistantPage } from '@/features/ai-assistant/assistant-context'
import { useProfile } from '@/features/session/session-context'
import { UserMessageError } from '@/lib/functions'
import type { EditorHandle } from './CodeEditor'
import { readDraft, writeDraft } from './drafts'
import type { SubmitResult } from './judge'
import { LANGUAGE_LABEL, type Language, type Mode, type Sample } from './problems'
import { describeForTutor } from './feedback'
import { ResultPanel, type Activity } from './ResultPanel'

const CodeEditor = lazy(() => import('./CodeEditor'))
const textArea =
  'mt-2 block w-full rounded-lg border border-line-strong bg-surface p-3 font-mono placeholder:text-muted'

interface Props {
  /** Names the saved draft: a problem id, or a scratch pad name. */
  taskId: string
  /** Omitted for the scratch pad, which has nothing to submit. */
  problemId?: string
  mode: Mode
  language: Language
  starterCode: string
  samples: Sample[]
  languagePicker?: ReactNode
  onGraded?: (result: SubmitResult) => void
  /** Shown under an accepted result, such as a link to the next problem. */
  next?: ReactNode
}

/** The editor, its controls and its results. Mount it with a new key for each task. */
export function Workspace({ taskId, problemId, mode, language, starterCode, samples, languagePicker, onGraded, next }: Props) {
  const { judge } = useServices()
  const student = useProfile().avatarSeed
  const ids = useId()
  const editor = useRef<EditorHandle>(null)
  const isTrace = mode === 'trace'
  const starter = isTrace ? '' : starterCode

  const [code, setCode] = useState(() => readDraft(student, taskId) ?? starter)
  const [stdin, setStdin] = useState(samples[0]?.input ?? '')
  const [activity, setActivity] = useState<Activity>({ kind: 'idle' })
  const [replaced, setReplaced] = useState<string | null>(null)
  const [draftSaved, setDraftSaved] = useState(true)
  const mounted = useRef(true)
  const result = useRef<HTMLDivElement>(null)
  const busy = activity.kind === 'busy'

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const finished = activity.kind === 'ran' || activity.kind === 'graded' || activity.kind === 'failed'
  useEffect(() => {
    if (finished) result.current?.scrollIntoView({ block: 'start' })
  }, [finished])

  // What the AI tutor may see, read only at the moment a student asks something.
  useAssistantPage({
    problemId,
    hasCode: true,
    read: () => ({
      source: isTrace ? `${starterCode}\n/* The student's prediction of the output:\n${code}\n*/` : code,
      result: describeForTutor(activity),
    }),
  })

  function change(next: string) {
    setCode(next)
    setDraftSaved(writeDraft(student, taskId, next, starter))
    setReplaced(null)
  }

  async function perform(action: 'run' | 'submit', work: () => Promise<Activity>) {
    if (busy) return
    setActivity({ kind: 'busy', action })
    let outcome: Activity
    try {
      outcome = await work()
    } catch (error) {
      const message =
        error instanceof UserMessageError ? error.message : 'Something went wrong. Nothing was checked. Please try again.'
      outcome = { kind: 'failed', message }
    }
    // The student may have opened another problem while waiting.
    if (mounted.current) setActivity(outcome)
  }

  function run() {
    void perform('run', async () => {
      const result = await judge.run({ problemId, language, source: code, stdin })
      return { kind: 'ran', result, sample: problemId ? samples.find((s) => s.input.trimEnd() === stdin.trimEnd()) : undefined }
    })
  }
  function submit() {
    if (!problemId) return
    void perform('submit', async () => {
      const result = await judge.submit({ problemId, source: code })
      if (mounted.current) onGraded?.(result)
      return { kind: 'graded', result }
    })
  }
  function reset() {
    const previous = code
    editor.current?.replace(starter)
    setReplaced(previous)
  }

  let idleText = 'Run your program to see what it prints.'
  if (isTrace) idleText = 'Work it out by hand, then check your answer.'
  else if (problemId) idleText = 'Run tries your code with the input above. Submit checks it against hidden tests.'

  return (
    <section aria-label="Workspace" className="flex min-w-0 flex-col lg:min-h-0">
      <div className="flex min-h-12 shrink-0 items-center justify-between gap-3 bg-editor px-4 text-sm text-editor-text">
        {languagePicker ?? <span className="font-mono">{isTrace ? 'Program to read' : LANGUAGE_LABEL[language]}</span>}
        {!isTrace && (
          <button
            type="button"
            onClick={reset}
            disabled={code === starter}
            className="inline-flex min-h-11 items-center gap-1.5 rounded px-2 font-semibold hover:text-white disabled:text-editor-muted"
          >
            <RotateCcw aria-hidden="true" className="size-4" /> Reset code
          </button>
        )}
      </div>

      <div className="h-104 min-h-0 bg-editor lg:h-auto lg:flex-1">
        <Suspense fallback={<p className="p-4 font-mono text-editor-muted">Loading the editor…</p>}>
          {isTrace ? (
            <CodeEditor initialCode={starterCode} label="Program to read" readOnly />
          ) : (
            <CodeEditor ref={editor} initialCode={code} label="Code editor" onChange={change} onRun={run} />
          )}
        </Suspense>
      </div>

      <div className="sticky bottom-16 z-5 flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-y border-line bg-surface px-4 py-3 md:bottom-0 lg:static">
        {!isTrace && (
          <Button variant={problemId ? 'quiet' : 'primary'} onClick={run} disabled={busy} title="Ctrl+Enter or Cmd+Enter">
            <Play aria-hidden="true" className="size-4" /> Run
          </Button>
        )}
        {problemId && (
          <Button onClick={submit} disabled={busy}>
            <Send aria-hidden="true" className="size-4" /> {isTrace ? 'Check my answer' : 'Submit'}
          </Button>
        )}
        {replaced !== null && (
          <p role="status" className="text-sm">
            Starter code restored.{' '}
            <button
              type="button"
              onClick={() => editor.current?.replace(replaced)}
              className="min-h-6 font-semibold text-brand underline"
            >
              Undo
            </button>
          </p>
        )}
        {!draftSaved && (
          <p className="text-sm text-danger">This browser isn't saving your work. Copy it before you leave.</p>
        )}
        {!isTrace && (
          <p className="ml-auto hidden text-sm text-muted xl:block">Press Escape, then Tab, to leave the editor</p>
        )}
      </div>

      <div className="grid content-start gap-5 bg-surface p-4 sm:p-5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
        {isTrace ? (
          <div>
            <label htmlFor={`${ids}-answer`} className="font-semibold">
              What does it print?
            </label>
            <textarea
              id={`${ids}-answer`}
              value={code}
              rows={6}
              spellCheck={false}
              autoCapitalize="off"
              onChange={(event) => change(event.target.value)}
              className={textArea}
            />
          </div>
        ) : (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor={`${ids}-stdin`} className="font-semibold">
                Input for your program
              </label>
              <div className="flex gap-2">
                {samples.map(
                  (sample, i) =>
                    sample.input && (
                      <button
                        key={sample.input}
                        type="button"
                        aria-pressed={sample.input === stdin}
                        onClick={() => setStdin(sample.input)}
                        className="min-h-8 rounded border border-line-strong px-2.5 text-sm font-semibold hover:border-brand aria-pressed:border-brand aria-pressed:bg-brand-tint aria-pressed:text-brand-deep"
                      >
                        Sample {i + 1}
                      </button>
                    ),
                )}
              </div>
            </div>
            <textarea
              id={`${ids}-stdin`}
              value={stdin}
              rows={Math.min(6, Math.max(2, stdin.trimEnd().split('\n').length))}
              spellCheck={false}
              autoCapitalize="off"
              placeholder="Leave empty if your program reads nothing"
              onChange={(event) => setStdin(event.target.value)}
              className={`${textArea} text-sm`}
            />
          </div>
        )}
        <div
          ref={result}
          role="status"
          aria-label="Result"
          className="min-w-0 scroll-mt-16 border-t border-line pt-5 lg:scroll-mt-0"
        >
          <ResultPanel activity={activity} idleText={idleText} next={next} />
        </div>
      </div>
    </section>
  )
}
