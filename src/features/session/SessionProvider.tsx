import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { describeError, type ProfileService } from './profile-service'
import { SessionContext, type EmailActions, type SessionState } from './session-context'

interface Props {
  service: ProfileService
  /** Set only when the site can send emails; see docs/deployment.md. */
  emailEnabled?: boolean
  children: ReactNode
}

export function SessionProvider({ service, emailEnabled = false, children }: Props) {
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

  const email = useMemo<EmailActions | null>(() => {
    if (!emailEnabled) return null
    const reload = async () => {
      const profile = await service.restore()
      setState(profile ? { status: 'ready', profile } : { status: 'new' })
    }
    return {
      requestLink: service.requestLink,
      requestSignIn: service.requestSignIn,
      confirmLink: (address, code) => service.confirmLink(address, code).then(reload),
      confirmSignIn: (address, code) => service.confirmSignIn(address, code).then(reload),
      signOut: () => service.signOut().then(reload),
    }
  }, [service, emailEnabled])

  const value = useMemo(() => ({ state, retry, start, rename, email }), [state, retry, start, rename, email])
  return <SessionContext value={value}>{children}</SessionContext>
}
