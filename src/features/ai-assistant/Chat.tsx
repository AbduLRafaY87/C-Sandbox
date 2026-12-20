import { ArrowUp, CircleAlert, FileCode2 } from 'lucide-react'
import { useEffect, useId, useRef, useState, type RefObject } from 'react'
import { useServices } from '@/app/services'
import { Button } from '@/components/Button'
import { Prose } from '@/components/Prose'
import { UserMessageError } from '@/lib/functions'
import { PROVIDERS, type ChatTurn, type Connection, type Mode } from './ai'
import type { AssistantPage } from './assistant-context'
import { CompanionMark } from './CompanionMark'

const MODES: Record<Mode, { label: string; asks: string; needs?: 'problem' | 'code' }> = {
  hint: { label: 'Hint', asks: 'Give me a small hint.', needs: 'problem' },
  steps: { label: 'Break it down', asks: 'Help me break this into steps.', needs: 'problem' },
  error: { label: 'Explain error', asks: 'Help me understand this error.', needs: 'code' },
  review: { label: 'Review code', asks: 'Review my approach.', needs: 'code' },
  concept: { label: 'Explain concept', asks: 'Explain this topic simply.' },
}
const fits = (needs: 'problem' | 'code' | undefined, page: AssistantPage | null) =>
  needs === 'problem' ? Boolean(page?.problemId) : needs === 'code' ? Boolean(page?.hasCode) : true

/** One-tap questions for an empty conversation. Each is a normal question that the student could also type. */
const STARTERS: { text: string; mode: Mode; question: string; needs?: 'problem' | 'code' }[] = [
  { text: 'Explain this problem', mode: 'steps', question: 'Explain this problem to me in simple words.', needs: 'problem' },
  { text: 'Give me a hint', mode: 'hint', question: 'Give me a hint.', needs: 'problem' },
  { text: 'Help me debug my code', mode: 'error', question: 'Help me debug my code.', needs: 'code' },
  { text: 'Explain pointers', mode: 'concept', question: 'Explain pointers.' },
  { text: 'Teach me with an example', mode: 'concept', question: 'Teach me one important idea of C with a small example.' },
]

interface Props {
  page: AssistantPage | null
  connection: Connection
  /** Changes each time the panel opens, so the cursor is ready in the message box. */
  visits: number
}

export function Chat({ page, connection, visits }: Props) {
  const { ai } = useServices()
  const modes = (Object.keys(MODES) as Mode[]).filter((mode) => fits(MODES[mode].needs, page))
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
    return () => {
      mounted.current = false
    }
  }, [])
  useEffect(() => input.current?.focus(), [visits])
  useEffect(() => {
    if (turns.length || busy || error) end.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })
  }, [turns, busy, error])

  async function send(asking: Mode, typed: string) {
    if (busy) return
    const text = typed.trim()
    if (asking === 'concept' && !text && !page?.topic) {
      setError('Which concept should I explain? For example: pointers.')
      input.current?.focus()
      return
    }
    const asked: ChatTurn = { role: 'student', text: text || MODES[asking].asks }
    const history = turns
    setTurns([...history, asked])
    setQuestion('')
    setError('')
    setBusy(true)
    try {
      const { source, result } = page?.read() ?? { source: '', result: '' }
      const reply = await ai.ask({
        mode: asking,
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
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5">
        {turns.length === 0 && !busy && (
          <EmptyState
            starters={STARTERS.filter((s) => fits(s.needs, page))}
            onPick={(starter) => {
              setMode(starter.mode)
              void send(starter.mode, starter.question)
            }}
          />
        )}
        <ol aria-live="polite" className="space-y-6">
          {turns.map((turn, i) => (
            <ChatMessage key={i} turn={turn} />
          ))}
        </ol>
        <div role="status">{busy && <Thinking />}</div>
        {error && (
          <div
            role="alert"
            className="mt-5 flex animate-rise gap-3 rounded-card border border-danger/30 bg-danger-tint p-4 text-danger"
          >
            <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
            <p className="font-medium">{error}</p>
          </div>
        )}
        <div ref={end} />
      </div>
      <ChatComposer
        input={input}
        modes={modes}
        mode={mode}
        onMode={setMode}
        question={question}
        onQuestion={setQuestion}
        onSend={() => void send(mode, question)}
        busy={busy}
        page={page}
        provider={PROVIDERS[connection.provider].name}
      />
    </>
  )
}

function EmptyState({
  starters,
  onPick,
}: {
  starters: typeof STARTERS
  onPick: (starter: (typeof STARTERS)[number]) => void
}) {
  return (
    <div className="stagger flex flex-col items-start gap-4 pt-6">
      <CompanionMark size="size-14" />
      <h3 className="text-2xl font-extrabold">Your coding companion is ready.</h3>
      <p className="text-muted">
        Stuck on a problem? Need help understanding a concept? Let's work through it together.
      </p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {starters.map((starter) => (
          <li key={starter.text}>
            <button
              type="button"
              onClick={() => onPick(starter)}
              className="min-h-10 rounded-full border border-line-strong bg-surface px-4 text-sm font-semibold transition duration-200 hover:-translate-y-0.5 hover:border-brand hover:text-brand active:translate-y-0"
            >
              {starter.text}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

function ChatMessage({ turn }: { turn: ChatTurn }) {
  if (turn.role === 'student')
    return (
      <li className="flex animate-rise justify-end">
        <p className="max-w-[85%] rounded-2xl rounded-br-md bg-brand px-4 py-2.5 break-words whitespace-pre-wrap text-white">
          <span className="sr-only">You: </span>
          {turn.text}
        </p>
      </li>
    )
  return (
    <li className="flex animate-rise gap-3">
      <CompanionMark size="size-8" />
      <div className="min-w-0 flex-1 pt-0.5 break-words">
        <span className="sr-only">AI answer: </span>
        <Prose text={turn.text} />
      </div>
    </li>
  )
}

function Thinking() {
  return (
    <div className="mt-6 flex animate-rise items-center gap-3">
      <CompanionMark size="size-8" />
      <p className="flex items-center gap-2 text-muted">
        Thinking
        <span aria-hidden="true" className="flex gap-1">
          {[0, 160, 320].map((delay) => (
            <span
              key={delay}
              className="size-1.5 animate-think rounded-full bg-brand"
              style={{ animationDelay: `${delay}ms` }}
            />
          ))}
        </span>
      </p>
    </div>
  )
}

interface ComposerProps {
  input: RefObject<HTMLTextAreaElement | null>
  modes: Mode[]
  mode: Mode
  onMode: (mode: Mode) => void
  question: string
  onQuestion: (question: string) => void
  onSend: () => void
  busy: boolean
  page: AssistantPage | null
  provider: string
}

function ChatComposer({ input, modes, mode, onMode, question, onQuestion, onSend, busy, page, provider }: ComposerProps) {
  const id = useId()
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onSend()
      }}
      className="border-t border-line bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
    >
      {page?.title && (
        <p className="mb-3 flex items-center gap-2 text-sm text-muted">
          <FileCode2 aria-hidden="true" className="size-4 shrink-0 text-brand" />
          <span className="truncate">
            Looking at <span className="font-semibold text-ink">{page.title}</span>
          </span>
        </p>
      )}
      <fieldset>
        <legend className="sr-only">What do you need?</legend>
        <div className="mb-3 flex flex-wrap gap-1.5">
          {modes.map((name) => (
            <label
              key={name}
              className="cursor-pointer rounded-full bg-sunken px-3 py-1 text-sm font-semibold text-muted transition-colors hover:text-ink has-checked:bg-brand has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-info"
            >
              <input
                type="radio"
                name={`${id}-mode`}
                checked={mode === name}
                onChange={() => onMode(name)}
                className="sr-only"
              />
              {MODES[name].label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="field flex items-end gap-2 p-1.5 focus-within:border-brand">
        <label className="min-w-0 flex-1">
          <span className="sr-only">Your question</span>
          <textarea
            ref={input}
            value={question}
            rows={1}
            maxLength={4000}
            placeholder={mode === 'concept' ? 'Which concept?' : 'Add a question (optional)'}
            onChange={(event) => onQuestion(event.target.value)}
            onKeyDown={(event) => {
              // Shift+Enter makes a new line. Enter while composing text belongs to the keyboard.
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault()
                onSend()
              }
            }}
            className="block field-sizing-content max-h-36 min-h-10 w-full resize-none bg-transparent px-2.5 py-2 outline-none placeholder:text-muted"
          />
        </label>
        <Button type="submit" disabled={busy} className="size-10 min-h-0! px-0!">
          <ArrowUp aria-hidden="true" className="size-5" />
          <span className="sr-only">Send</span>
        </Button>
      </div>
      <p className="mt-2.5 text-xs text-muted">
        AI can be wrong, so check with Run. {page?.hasCode ? 'Your code and latest result are sent' : 'Your question is sent'} to{' '}
        {provider}. This chat isn't saved.
      </p>
    </form>
  )
}
