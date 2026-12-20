import { useId, useRef, useState, type ReactNode } from 'react'
import { describeError } from '@/features/session/profile-service'
import { parseDisplayName } from '@/lib/display-name'
import { Button } from './Button'

interface Props {
  label: ReactNode
  labelClassName?: string
  submitLabel: string
  initialValue?: string
  onChange?: (value: string) => void
  onSubmit: (name: string) => Promise<void>
}

export function NameForm({ label, labelClassName = 'font-semibold', submitLabel, initialValue = '', onChange, onSubmit }: Props) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState(initialValue)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit() {
    if (busy) return
    const result = parseDisplayName(value)
    if (!result.ok) {
      setError(result.message)
      input.current?.focus()
      return
    }
    setBusy(true)
    setError(null)
    try {
      await onSubmit(result.name)
      setValue(result.name)
    } catch (cause) {
      setError(describeError(cause))
    }
    setBusy(false)
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        void submit()
      }}
    >
      <label htmlFor={id} className={`block ${labelClassName}`}>
        {label}
      </label>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <input
          ref={input}
          id={id}
          value={value}
          placeholder="e.g. Rafay"
          autoComplete="nickname"
          dir="auto"
          maxLength={60}
          aria-invalid={error !== null}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => {
            setValue(event.target.value)
            setError(null)
            onChange?.(event.target.value)
          }}
          className="min-h-12 w-full min-w-0 flex-1 rounded-lg border border-line-strong bg-surface px-4 text-lg placeholder:text-muted aria-invalid:border-danger"
        />
        <Button type="submit" disabled={busy} className="min-h-12 px-7">
          {busy ? 'Saving…' : submitLabel}
        </Button>
      </div>
      <p id={`${id}-error`} role="alert" className="mt-2 min-h-6 text-sm font-medium text-danger">
        {error}
      </p>
    </form>
  )
}
