import { useId, useState, type ReactNode } from 'react'
import { Button } from '@/components/Button'
import { describeError } from '@/features/session/profile-service'

interface Props {
  /** Emails a code to the address. */
  onRequest: (email: string) => Promise<void>
  onConfirm: (email: string, code: string) => Promise<void>
  /** Shown after the code was sent, for example when it might not arrive. */
  sentNote: ReactNode
  confirmLabel: string
}

/** Two steps: an email address, then the code that was sent to it. */
export function EmailCodeForm({ onRequest, onConfirm, sentNote, confirmLabel }: Props) {
  const id = useId()
  const [email, setEmail] = useState('')
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function perform(work: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await work()
    } catch (cause) {
      setError(describeError(cause))
    }
    setBusy(false)
  }

  function submit() {
    if (sentTo === null) {
      const address = email.trim()
      if (!/^\S+@\S+\.\S+$/.test(address)) return setError('Enter a complete email address, such as name@example.com.')
      return void perform(async () => {
        await onRequest(address)
        setSentTo(address)
        setCode('')
      })
    }
    const digits = code.replace(/\D/g, '')
    if (digits.length < 6) return setError('Enter the whole code from the email.')
    void perform(() => onConfirm(sentTo, digits))
  }

  const field = 'mt-2 block min-h-12 w-full rounded-lg border border-line-strong bg-surface px-4 text-lg'
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
      className="space-y-4"
    >
      {sentTo === null ? (
        <div>
          <label htmlFor={`${id}-email`} className="font-semibold">
            Email address
          </label>
          <input
            id={`${id}-email`}
            type="email"
            value={email}
            autoComplete="email"
            aria-describedby={`${id}-error`}
            onChange={(event) => {
              setEmail(event.target.value)
              setError('')
            }}
            className={field}
          />
        </div>
      ) : (
        <div>
          <p className="mb-4">{sentNote}</p>
          <label htmlFor={`${id}-code`} className="font-semibold">
            Code sent to <span className="break-all">{sentTo}</span>
          </label>
          <input
            id={`${id}-code`}
            // Appears after a button press, so moving the focus here is what the student expects.
            // eslint-disable-next-line jsx-a11y/no-autofocus
            autoFocus
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            maxLength={14}
            aria-describedby={`${id}-error`}
            onChange={(event) => {
              setCode(event.target.value)
              setError('')
            }}
            className={`${field} font-mono tracking-widest`}
          />
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={busy}>
          {busy ? 'One moment…' : sentTo === null ? 'Email me a code' : confirmLabel}
        </Button>
        {sentTo !== null && (
          <Button
            variant="quiet"
            disabled={busy}
            onClick={() => {
              setSentTo(null)
              setError('')
            }}
          >
            Use another address
          </Button>
        )}
      </div>
      <p id={`${id}-error`} role="alert" className="min-h-6 font-medium text-danger">
        {error}
      </p>
    </form>
  )
}
