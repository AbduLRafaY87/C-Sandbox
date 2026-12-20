import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { useServices } from '@/app/services'
import { Button } from '@/components/Button'
import { LoadStatus } from '@/components/LoadStatus'
import { describeError } from '@/features/session/profile-service'
import { UserMessageError } from '@/lib/functions'
import { useLoad } from '@/lib/use-load'
import { PROVIDERS, type Connection, type ProviderName } from './ai'

const messageFor = (error: unknown) => (error instanceof UserMessageError ? error.message : describeError(error))

export function AiSettings() {
  const { ai } = useServices()
  const load = useCallback(() => ai.connection(), [ai])
  const [state, reload] = useLoad(load)
  const { hash } = useLocation()
  const section = useRef<HTMLElement>(null)
  const loaded = state.status === 'ready'

  // Wait for the form: scrolling earlier would stop too high on a page that is still short.
  useEffect(() => {
    if (loaded && hash === '#ai') section.current?.scrollIntoView()
  }, [loaded, hash])

  return (
    <section ref={section} id="ai" aria-labelledby="ai-title" className="mt-12 scroll-mt-20 border-t border-line pt-8">
      <h2 id="ai-title" className="text-2xl font-bold">
        AI companion
      </h2>
      <p className="mt-2 text-muted">
        Optional. Your companion gives hints and explains errors with an API key from your own AI account. Everything else on
        this site works without it.
      </p>
      <div className="mt-5">
        {state.status !== 'ready' ? (
          <LoadStatus
            label="Checking your connection…"
            message={state.status === 'error' ? state.message : undefined}
            onRetry={reload}
          />
        ) : state.data ? (
          <Connected connection={state.data} onChange={reload} />
        ) : (
          <ConnectForm onSaved={reload} />
        )}
      </div>
    </section>
  )
}

function Connected({ connection, onChange }: { connection: Connection; onChange: () => void }) {
  const { ai } = useServices()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function disconnect() {
    setBusy(true)
    setError('')
    try {
      await ai.disconnect()
      onChange()
    } catch (cause) {
      setError(messageFor(cause))
      setBusy(false)
    }
  }

  return (
    <div className="rounded-lg border border-line-strong bg-surface p-5">
      <p className="text-lg font-semibold">{PROVIDERS[connection.provider].name} is connected</p>
      <p className="mt-1 text-muted">
        Key ending in <span className="font-mono text-ink">{connection.hint}</span>, saved{' '}
        {new Date(connection.savedAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {confirming ? (
          <>
            <p className="w-full">
              Delete the saved key? You can connect again later. To stop the key from working anywhere, also delete it in
              your provider's account.
            </p>
            <Button onClick={() => void disconnect()} disabled={busy}>
              {busy ? 'Deleting…' : 'Delete the key'}
            </Button>
            <Button variant="quiet" onClick={() => setConfirming(false)} disabled={busy}>
              Keep it
            </Button>
          </>
        ) : (
          <Button variant="quiet" onClick={() => setConfirming(true)}>
            Disconnect
          </Button>
        )}
      </div>
      <p role="alert" className="mt-2 font-medium text-danger">
        {error}
      </p>
    </div>
  )
}

type Outcome = { tone: 'good' | 'bad'; text: string } | null

function ConnectForm({ onSaved }: { onSaved: () => void }) {
  const { ai } = useServices()
  const id = useId()
  // No provider is chosen in advance: a key works with one provider only, so the student has to decide.
  const [provider, setProvider] = useState<ProviderName | null>(null)
  const [apiKey, setApiKey] = useState('')
  const [busy, setBusy] = useState<'test' | 'save' | null>(null)
  const [outcome, setOutcome] = useState<Outcome>(null)

  async function perform(action: 'test' | 'save') {
    if (busy) return
    if (!provider) return setOutcome({ tone: 'bad', text: 'Choose your AI provider first.' })
    if (!apiKey.trim()) return setOutcome({ tone: 'bad', text: 'Paste your API key first.' })
    setBusy(action)
    setOutcome(null)
    try {
      await ai[action](provider, apiKey)
      if (action === 'save') {
        // Forget the key as soon as the server has it.
        setApiKey('')
        onSaved()
        return
      }
      setOutcome({ tone: 'good', text: `${PROVIDERS[provider].name} accepts this key. It has not been saved yet.` })
    } catch (error) {
      setOutcome({ tone: 'bad', text: messageFor(error) })
    }
    setBusy(null)
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        void perform('save')
      }}
      className="space-y-5"
    >
      <fieldset>
        <legend className="font-semibold">Your AI provider</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {(Object.keys(PROVIDERS) as ProviderName[]).map((name) => (
            <label
              key={name}
              className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-line-strong bg-surface px-4 font-semibold has-checked:border-brand has-checked:bg-brand-tint"
            >
              <input
                type="radio"
                name={`${id}-provider`}
                checked={provider === name}
                onChange={() => {
                  setProvider(name)
                  setOutcome(null)
                }}
                className="size-4 accent-brand"
              />
              {PROVIDERS[name].name}
            </label>
          ))}
        </div>
      </fieldset>
      {provider && (
        <p>
          Create a key in{' '}
          <a href={PROVIDERS[provider].keysUrl} target="_blank" rel="noreferrer" className="font-semibold text-brand underline">
            {PROVIDERS[provider].keysLabel}
          </a>
          . {PROVIDERS[provider].note}
        </p>
      )}
      <div>
        <label htmlFor={`${id}-key`} className="font-semibold">
          API key
        </label>
        <input
          id={`${id}-key`}
          type="password"
          value={apiKey}
          // Not a login, so password managers should leave it alone.
          autoComplete="off"
          data-1p-ignore
          data-lpignore="true"
          spellCheck={false}
          maxLength={400}
          onChange={(event) => {
            setApiKey(event.target.value)
            setOutcome(null)
          }}
          className="mt-2 block min-h-12 w-full rounded-lg border border-line-strong bg-surface px-4 font-mono"
        />
      </div>
      <ul className="list-disc space-y-1.5 pl-5 text-muted marker:text-brand">
        <li>Your provider may charge you for what the companion uses. Set a spending limit in your account.</li>
        <li>The key is encrypted on our server and is never shown again, not even to you.</li>
        <li>When you ask something, your question, your code and the problem text go to your provider.</li>
        <li>You can delete the key here at any time.</li>
      </ul>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={busy !== null}>
          {busy === 'save' ? 'Checking and saving…' : 'Save key'}
        </Button>
        <Button variant="quiet" onClick={() => void perform('test')} disabled={busy !== null}>
          {busy === 'test' ? 'Testing…' : 'Test key'}
        </Button>
      </div>
      <p role="status" className={`min-h-6 font-medium ${outcome?.tone === 'good' ? 'text-success' : 'text-danger'}`}>
        {outcome?.text}
      </p>
    </form>
  )
}
