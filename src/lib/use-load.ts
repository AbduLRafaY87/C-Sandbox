import { useCallback, useEffect, useState } from 'react'
import { describeError } from '@/features/session/profile-service'

export type Loaded<T> = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; data: T }

/** Loads data for a page. `load` must be stable (useCallback); a new function starts a new load. */
export function useLoad<T>(load: () => Promise<T>): [Loaded<T>, () => void] {
  const [attempt, setAttempt] = useState(0)
  const [settled, setSettled] = useState<{ load: () => Promise<T>; attempt: number; state: Loaded<T> } | null>(null)

  useEffect(() => {
    let active = true
    const settle = (state: Loaded<T>) => active && setSettled({ load, attempt, state })
    load().then(
      (data) => settle({ status: 'ready', data }),
      (error: unknown) => settle({ status: 'error', message: describeError(error) }),
    )
    return () => {
      active = false
    }
  }, [load, attempt])

  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  // A result from an earlier load or attempt is stale, so the page shows "loading" instead.
  const current = settled?.load === load && settled.attempt === attempt
  return [current ? settled.state : { status: 'loading' }, retry]
}
