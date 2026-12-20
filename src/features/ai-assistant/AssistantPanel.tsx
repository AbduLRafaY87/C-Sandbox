import { Send, Sparkles, X } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState, type RefObject } from 'react'
import { Link } from 'react-router'
import { useServices } from '@/app/services'
import { Button } from '@/components/Button'
import { LoadStatus } from '@/components/LoadStatus'
import { Prose } from '@/components/Prose'
import { UserMessageError } from '@/lib/functions'
import { useLoad } from '@/lib/use-load'
import { PROVIDERS, type ChatTurn, type Connection, type Mode } from './ai'
import { useAssistant, type AssistantPage } from './assistant-context'

const MODES: Record<Mode, { label: string; asks: string; needs?: 'problem' | 'code' }> = {
  hint: { label: 'Give me a hint', asks: 'Give me a small hint.', needs: 'problem' },
  steps: { label: 'Break it into steps', asks: 'Help me break this into steps.', needs: 'problem' },
  error: { label: 'Explain my error', asks: 'Help me understand this error.', needs: 'code' },
  review: { label: 'Review my code', asks: 'Review my approach.', needs: 'code' },
  concept: { label: 'Explain a concept', asks: 'Explain this topic simply.' },
}
const available = (page: AssistantPage | null) =>
  (Object.keys(MODES) as Mode[]).filter((mode) => {
    const { needs } = MODES[mode]
    if (needs === 'problem') return Boolean(page?.problemId)
    return needs === 'code' ? Boolean(page?.hasCode) : true
  })

/** The tutor's side panel. It does not block the page, so the code stays visible and editable. */
export function AssistantPanel({ opener }: { opener: RefObject<HTMLButtonElement | null> }) {
  const { open, setOpen } = useAssistant()
  if (!open) return null
  const close = () => {
    setOpen(false)
    opener.current?.focus()
  }
  return (
    // Escape is a convenience on top of the close button, so this needs no role of its own.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <aside
      aria-label="AI tutor"
      onKeyDown={(event) => {
        if (event.key === 'Escape') close()
      }}
      className="fixed inset-0 z-30 flex flex-col border-line bg-surface sm:left-auto sm:w-104 sm:border-l sm:shadow-2xl"
    >
      <header className="flex items-center justify-between border-b border-line py-2 pr-2 pl-5">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Sparkles aria-hidden="true" className="size-5 text-brand" /> AI tutor
        </h2>
        <button
          type="button"
          aria-label="Close the AI tutor"
          onClick={close}
          className="grid size-11 place-items-center rounded-lg hover:text-brand"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      </header>
      <PanelBody onLeave={() => setOpen(false)} />
    </aside>
  )
}

function PanelBody({ onLeave }: { onLeave: () => void }) {
  const { ai } = useServices()
  const { page } = useAssistant()
  const load = useCallback(() => ai.connection(), [ai])
  const [state, retry] = useLoad(load)

  if (state.status !== 'ready')
    return (
      <div className="p-5">
        <LoadStatus
          label="Opening the tutor…"
          message={state.status === 'error' ? state.message : undefined}
          onRetry={retry}
        />
      </div>
    )
  if (!state.data)
    return (
      <div className="space-y-4 p-5">
        <p className="text-lg font-semibold">Connect your own AI account</p>
        <p>
          The tutor gives hints, explains errors and reviews your code. It needs an API key from OpenAI or Google Gemini,
          and your provider may charge for it.
        </p>
        <p className="text-muted">It is optional. Every problem already has its own hints.</p>
        <Link
          to="/profile#ai"
          onClick={onLeave}
          className="inline-flex min-h-11 items-center rounded-lg bg-brand px-5 font-semibold text-white hover:bg-brand-deep"
        >
          Set up the tutor
        </Link>
      </div>
    )
  // A new page starts a new conversation, so old code is not mixed into new questions.
  return <Chat key={page?.problemId ?? page?.topic ?? 'general'} page={page} connection={state.data} />
}

function Chat({ page, connection }: { page: AssistantPage | null; connection: Connection }) {
  const { ai } = useServices()
  const id = useId()
  const modes = available(page)
  const [mode, setMode] = useState<Mode>(modes[0] ?? 'concept')
  const [question, setQuestion] = useState('')
  const [turns, setTurns] = useState<ChatTurn[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const input = useRef<HTMLTextAreaElement>(null)
  const end = useRef<HTMLDivElement>(null)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    input.current?.focus()
    return () => {
      mounted.current = false
    }
  }, [])
  useEffect(() => {
    if (turns.length || busy || error) end.current?.scrollIntoView({ block: 'end' })
  }, [turns, busy, error])

  async function send() {
    if (busy) return
    const text = question.trim()
    if (mode === 'concept' && !text && !page?.topic) {
      setError('Which concept should I explain? For example: pointers.')
      input.current?.focus()
      return
    }
    const asked: ChatTurn = { role: 'student', text: text || MODES[mode].asks }
    const history = turns
    setTurns([...history, asked])
    setQuestion('')
    setError('')
    setBusy(true)
    try {
      const { source, result } = page?.read() ?? { source: '', result: '' }
      const reply = await ai.ask({
        mode,
        question: text,
        history,
        source,
        result,
        ...(page?.problemId && { problemId: page.problemId }),
        ...(page?.topic && { topic: page.topic }),
      })
      if (!mounted.current) return
      const answer = reply.cut ? `${reply.text}\n\n(The answer was cut short because it was too long.)` : reply.text
      setTurns([...history, asked, { role: 'assistant', text: answer }])
    } catch (cause) {
      if (!mounted.current) return
      // Give the question back, so that nothing has to be typed again.
      setTurns(history)
      setQuestion(text)
      setError(cause instanceof UserMessageError ? cause.message : 'Something went wrong. Please try again.')
    }
    setBusy(false)
  }

  return (
    <>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
        {turns.length === 0 && (
          <p className="text-muted">
            Choose what you need and press Send. Add a question if you like. The tutor guides you and won't write the whole
            solution.
          </p>
        )}
        <ol aria-live="polite" className="space-y-5">
          {turns.map((turn, i) => (
            <li key={i}>
              {turn.role === 'student' ? (
                <p className="ml-8 rounded-lg bg-brand-tint px-4 py-2.5 break-words whitespace-pre-wrap">
                  <span className="sr-only">You: </span>
                  {turn.text}
                </p>
              ) : (
                <div className="break-words">
                  <p className="mb-1 text-sm font-semibold text-brand">AI answer</p>
                  <Prose text={turn.text} />
                </div>
              )}
            </li>
          ))}
        </ol>
        <p role="status" className="text-muted">
          {busy && 'Thinking…'}
        </p>
        {error && (
          <p role="alert" className="font-medium text-danger">
            {error}
          </p>
        )}
        <div ref={end} />
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          void send()
        }}
        className="space-y-3 border-t border-line p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <fieldset>
          <legend className="sr-only">What do you need?</legend>
          <div className="flex flex-wrap gap-2">
            {modes.map((name) => (
              <label
                key={name}
                className="cursor-pointer rounded-full border border-line-strong px-3 py-1 text-sm font-semibold hover:border-brand has-checked:border-brand has-checked:bg-brand has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-info"
              >
                <input
                  type="radio"
                  name={`${id}-mode`}
                  checked={mode === name}
                  onChange={() => setMode(name)}
                  className="sr-only"
                />
                {MODES[name].label}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex items-end gap-2">
          <label className="flex-1">
            <span className="sr-only">Your question</span>
            <textarea
              ref={input}
              value={question}
              rows={2}
              maxLength={4000}
              placeholder={mode === 'concept' ? 'Which concept?' : 'Add a question (optional)'}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={(event) => {
                // Shift+Enter makes a new line. Enter while composing text belongs to the keyboard.
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault()
                  void send()
                }
              }}
              className="block w-full resize-none rounded-lg border border-line-strong bg-surface px-3 py-2 placeholder:text-muted"
            />
          </label>
          <Button type="submit" disabled={busy} className="px-4!">
            <Send aria-hidden="true" className="size-4" /> Send
          </Button>
        </div>
        <p className="text-sm text-muted">
          AI can be wrong, so check with Run.{' '}
          {page?.hasCode ? 'Your code and latest result are sent' : 'Your question is sent'} to{' '}
          {PROVIDERS[connection.provider].name}. This chat isn't saved.
        </p>
      </form>
    </>
  )
}
