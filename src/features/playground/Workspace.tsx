import { FileCode2, Play, RotateCcw, Send, Sparkles } from 'lucide-react'
import { lazy, Suspense, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { useServices } from '@/app/services'
import { Button } from '@/components/Button'
import { AssistantContext, useAssistantPage } from '@/features/ai-assistant/assistant-context'
import { useProfile } from '@/features/session/session-context'
import { UserMessageError } from '@/lib/functions'
import type { EditorHandle } from './CodeEditor'
import { readDraft, writeDraft } from './drafts'
import { describeForTutor } from './feedback'
import type { SubmitResult } from './judge'
import { LANGUAGE_LABEL, type Language, type Mode, type Sample } from './problems'
import { ResultPanel, type Activity } from './ResultPanel'

const CodeEditor = lazy(() => import('./CodeEditor'))

interface Props {
  /** Names the saved draft: a problem id, or a scratch pad name. */
  taskId: string
  /** Shown to the student as what the AI companion is looking at. */
  title: string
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
export function Workspace({
  taskId,
  title,
  problemId,
  mode,
  language,
  starterCode,
  samples,
  languagePicker,
  onGraded,
  next,
}: Props) {
  const { judge } = useServices()
  const assistant = useContext(AssistantContext)
  const student = useProfile().avatarSeed
  const ids = useId()
  const editor = useRef<EditorHandle>(null)
  const isTrace = mode === 'trace'
  const starter = isTrace ? '' : starterCode

  const [code, setCode] = useState(() => readDraft(student, taskId) ?? starter)
  const [stdin, setStdin] = useState(samples[0]?.input ?? '')
  const [activity, setActivity] = useState<Activity>({ kind: 'idle' })
  const [tab, setTab] = useState<'input' | 'result'>('input')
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
    if (finished) result.current?.scrollIntoView({ block: 'nearest' })
  }, [finished])

  // What the AI companion may see, read only at the moment a student asks something.
  useAssistantPage({
    title,
    problemId,
    hasCode: true,
    read: () => {
      const selected = editor.current?.selection() ?? ''
      const shown = isTrace ? `${starterCode}\n/* The student's prediction of the output:\n${code}\n*/` : code
      return {
        source: selected.trim() ? `${shown}\n\n/* The student has selected this part: */\n${selected}` : shown,
        result: describeForTutor(activity),
      }
    },
  })

  function change(next: string) {
    setCode(next)
    setDraftSaved(writeDraft(student, taskId, next, starter))
    setReplaced(null)
  }

  async function perform(action: 'run' | 'submit', work: () => Promise<Activity>) {
    if (busy) return
    setActivity({ kind: 'busy', action })
    setTab('result')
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
  else if (problemId) idleText = 'Run tries your code with your test input. Submit checks it against hidden tests.'

  const resultView = (
    <div ref={result} role="status" aria-label="Result" className="min-w-0 scroll-my-4">
      <ResultPanel activity={activity} idleText={idleText} next={next} />
    </div>
  )

  return (
    <section aria-label="Workspace" className="flex min-w-0 flex-col gap-2.5 lg:h-full">
      <div className="flex flex-col overflow-hidden bg-editor lg:min-h-0 lg:flex-[1.15] lg:rounded-card">
        <div className="flex min-h-12 shrink-0 items-center justify-between gap-3 border-b border-night-line pr-2 pl-4 text-sm text-editor-text">
          {languagePicker ?? (
            <span className="flex items-center gap-2 font-mono">
              <FileCode2 aria-hidden="true" className="size-4 text-editor-keyword" />
              {isTrace ? 'Program to read' : 'main.c'}
              {!isTrace && <span className="text-editor-muted">{LANGUAGE_LABEL[language]}</span>}
            </span>
          )}
          {!isTrace && (
            <button
              type="button"
              onClick={reset}
              disabled={code === starter}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 font-medium transition hover:bg-night-raised disabled:text-editor-muted disabled:hover:bg-transparent"
            >
              <RotateCcw aria-hidden="true" className="size-4" /> Reset code
            </button>
          )}
        </div>
        <div className="h-104 min-h-0 lg:h-auto lg:flex-1">
          <Suspense fallback={<p className="p-4 font-mono text-editor-muted">Loading the editor…</p>}>
            {isTrace ? (
              <CodeEditor ref={editor} initialCode={starterCode} label="Program to read" readOnly />
            ) : (
              <CodeEditor ref={editor} initialCode={code} label="Code editor" onChange={change} onRun={run} />
            )}
          </Suspense>
        </div>
      </div>

      <div className="flex flex-col bg-surface lg:min-h-0 lg:flex-1 lg:overflow-hidden lg:rounded-card lg:border lg:border-line lg:shadow-card">
        <div className="sticky bottom-16 z-5 order-last flex shrink-0 flex-wrap items-center gap-2 border-t border-line bg-surface px-3 py-2.5 md:bottom-0 lg:static lg:order-none lg:border-t-0 lg:border-b">
          {!isTrace && (
            <Button
              variant={problemId ? 'quiet' : 'primary'}
              onClick={run}
              disabled={busy}
              title="Ctrl+Enter or Cmd+Enter"
              className="px-4!"
            >
              <Play aria-hidden="true" className="size-4" /> Run
            </Button>
          )}
          {problemId && (
            <Button onClick={submit} disabled={busy} className="px-4!">
              <Send aria-hidden="true" className="size-4" /> {isTrace ? 'Check my answer' : 'Submit'}
            </Button>
          )}
          {assistant && (
            <Button variant="ghost" onClick={() => assistant.setOpen(true)} className="px-3!">
              <Sparkles aria-hidden="true" className="size-4 text-brand" /> Get help
            </Button>
          )}
          {!isTrace && (
            <p className="ml-auto hidden pr-1 text-xs text-muted 2xl:block">Escape, then Tab, leaves the editor</p>
          )}
          {replaced !== null && (
            <p role="status" className="px-1 text-sm">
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
            <p className="px-1 text-sm text-danger">This browser isn't saving your work. Copy it before you leave.</p>
          )}
        </div>

        {isTrace ? (
          <div className="grid content-start gap-5 p-4 sm:p-5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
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
                className="field mt-2 block w-full p-3 font-mono"
              />
            </div>
            {resultView}
          </div>
        ) : (
          <>
            <div role="tablist" aria-label="Console" className="flex shrink-0 gap-1 px-3 pt-2.5">
              <ConsoleTab ids={ids} name="input" selected={tab} onSelect={setTab}>
                Test input
              </ConsoleTab>
              <ConsoleTab ids={ids} name="result" selected={tab} onSelect={setTab}>
                Result
              </ConsoleTab>
            </div>
            <div
              role="tabpanel"
              id={`${ids}-panel-input`}
              aria-labelledby={`${ids}-tab-input`}
              hidden={tab !== 'input'}
              className="p-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor={`${ids}-stdin`} className="text-sm text-muted">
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
                          className="min-h-8 rounded-full bg-sunken px-3 text-sm font-semibold text-muted transition-colors hover:text-ink aria-pressed:bg-brand-tint aria-pressed:text-brand-deep"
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
                rows={Math.min(8, Math.max(3, stdin.trimEnd().split('\n').length))}
                spellCheck={false}
                autoCapitalize="off"
                placeholder="Leave empty if your program reads nothing"
                onChange={(event) => setStdin(event.target.value)}
                className="field mt-2 block w-full p-3 font-mono text-sm"
              />
            </div>
            <div
              role="tabpanel"
              id={`${ids}-panel-result`}
              aria-labelledby={`${ids}-tab-result`}
              hidden={tab !== 'result'}
              className="p-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto"
            >
              {resultView}
            </div>
          </>
        )}
      </div>
    </section>
  )
}

interface TabProps {
  ids: string
  name: 'input' | 'result'
  selected: 'input' | 'result'
  onSelect: (name: 'input' | 'result') => void
  children: ReactNode
}
function ConsoleTab({ ids, name, selected, onSelect, children }: TabProps) {
  const other = name === 'input' ? 'result' : 'input'
  return (
    <button
      type="button"
      role="tab"
      id={`${ids}-tab-${name}`}
      aria-selected={selected === name}
      aria-controls={`${ids}-panel-${name}`}
      tabIndex={selected === name ? 0 : -1}
      onClick={() => onSelect(name)}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        onSelect(other)
        document.getElementById(`${ids}-tab-${other}`)?.focus()
      }}
      className="min-h-9 rounded-lg px-3 text-sm font-semibold text-muted transition-colors hover:text-ink aria-selected:bg-sunken aria-selected:text-ink"
    >
      {children}
    </button>
  )
}
