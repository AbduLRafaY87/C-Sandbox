import { Plus, Settings, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useServices } from '@/app/services'
import { buttonClass } from '@/components/Button'
import { LoadStatus } from '@/components/LoadStatus'
import { useLoad } from '@/lib/use-load'
import { PROVIDERS, type Connection } from './ai'
import { useAssistant } from './assistant-context'
import { Chat } from './Chat'
import { CompanionMark } from './CompanionMark'

/**
 * The coding companion's side panel. It is a native modal dialog, so the browser keeps the focus inside, closes it on
 * Escape and returns the focus afterwards. It stays mounted while closed, so a conversation survives a look at the code.
 */
export function AIChatDrawer() {
  const { open, setOpen } = useAssistant()
  const dialog = useRef<HTMLDialogElement>(null)
  // Nothing is loaded until the panel is opened for the first time.
  const [visits, setVisits] = useState(0)
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setVisits(visits + 1)
  }

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (open && !element.open) element.showModal()
    if (!open && element.open) element.close()
  }, [open])

  return (
    // Escape and the close button do the same for keyboard users; the click only adds "outside" for a mouse.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={dialog}
      aria-label="AI coding companion"
      onClose={() => setOpen(false)}
      onClick={(event) => {
        if (event.target === event.currentTarget) setOpen(false)
      }}
      className="drawer w-full max-w-none bg-paper text-ink shadow-float sm:w-[27rem] sm:rounded-l-panel"
    >
      {visits > 0 && <Panel visits={visits} onClose={() => setOpen(false)} />}
    </dialog>
  )
}

function Panel({ visits, onClose }: { visits: number; onClose: () => void }) {
  const { ai } = useServices()
  const { page } = useAssistant()
  const [chat, setChat] = useState(0)
  // Checked again on every visit, because the key may have been added or removed in the meantime.
  const load = useCallback(() => {
    void visits
    return ai.connection()
  }, [ai, visits])
  const [state, retry] = useLoad(load)
  const [known, setKnown] = useState<Connection | null | undefined>(undefined)
  if (state.status === 'ready' && state.data !== known) setKnown(state.data)
  // While checking again, the conversation from before stays on screen.
  const connection = state.status === 'ready' ? state.data : known

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        <CompanionMark />
        <div className="min-w-0 flex-1">
          <h2 className="font-display font-bold">Coding companion</h2>
          <p className="flex items-center gap-1.5 text-sm whitespace-nowrap text-muted">
            <span
              aria-hidden="true"
              className={`size-2 rounded-full ${connection ? 'bg-success' : 'bg-line-strong'}`}
            />
            {connection ? `Connected to ${PROVIDERS[connection.provider].name}` : 'Not connected'}
          </p>
        </div>
        <div className="flex">
        {connection && (
          <HeaderButton label="New conversation" onClick={() => setChat(chat + 1)}>
            <Plus aria-hidden="true" className="size-5" />
          </HeaderButton>
        )}
        <Link
          to="/profile#ai"
          onClick={onClose}
          aria-label="Companion settings"
          title="Companion settings"
          className="grid size-10 place-items-center rounded-control text-muted transition hover:bg-sunken hover:text-ink"
        >
          <Settings aria-hidden="true" className="size-5" />
        </Link>
        <HeaderButton label="Close" onClick={onClose}>
          <X aria-hidden="true" className="size-5" />
        </HeaderButton>
        </div>
      </header>
      {connection ? (
        // Another page, or the "new" button, starts a new conversation, so old code never mixes with new questions.
        <Chat key={`${page?.problemId ?? page?.topic ?? 'general'}-${chat}`} page={page} connection={connection} visits={visits} />
      ) : connection === undefined ? (
        <div className="p-5">
          <LoadStatus
            label="Waking up your companion…"
            message={state.status === 'error' ? state.message : undefined}
            onRetry={retry}
          />
        </div>
      ) : (
        <Invitation onClose={onClose} />
      )}
    </div>
  )
}

function HeaderButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid size-10 place-items-center rounded-control text-muted transition hover:bg-sunken hover:text-ink active:scale-95"
    >
      {children}
    </button>
  )
}

function Invitation({ onClose }: { onClose: () => void }) {
  return (
    <div className="stagger flex flex-1 flex-col justify-center gap-5 overflow-y-auto px-7 py-10">
      <CompanionMark size="size-14" />
      <h3 className="text-2xl font-extrabold">Meet your coding companion</h3>
      <p className="text-muted">
        Stuck on a problem, or on a concept? It gives hints, explains errors and reviews your code, without handing you the
        answer.
      </p>
      <p className="text-muted">
        It works with an API key from your own OpenAI or Google Gemini account, and your provider may charge for it. It is
        optional: every problem also has its own hints.
      </p>
      <Link to="/profile#ai" onClick={onClose} className={buttonClass('primary', 'self-start')}>
        Connect a key
      </Link>
    </div>
  )
}
