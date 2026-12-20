import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { describeError, type ProfileService } from './profile-service'
import { SessionContext, type SessionState } from './session-context'

export function SessionProvider({ service, children }: { service: ProfileService; children: ReactNode }) {
  const [state, setState] = useState<SessionState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    service.restore().then(
      (profile) => active && setState(profile ? { status: 'ready', profile } : { status: 'new' }),
      (error: unknown) => active && setState({ status: 'error', message: describeError(error) }),
    )
    return () => {
      active = false
    }
  }, [service, attempt])

  const retry = useCallback(() => {
    setState({ status: 'loading' })
    setAttempt((n) => n + 1)
  }, [])
  const start = useCallback(
    async (name: string) => setState({ status: 'ready', profile: await service.create(name) }),
    [service],
  )
  const rename = useCallback(
    async (name: string) => setState({ status: 'ready', profile: await service.rename(name) }),
    [service],
  )

  const value = useMemo(() => ({ state, retry, start, rename }), [state, retry, start, rename])
  return <SessionContext value={value}>{children}</SessionContext>
}
