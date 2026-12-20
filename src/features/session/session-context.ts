import { createContext, useContext } from 'react'
import type { Profile } from './profile-service'

export type SessionState =
  | { status: 'loading' }
  | { status: 'new' }
  | { status: 'ready'; profile: Profile }
  | { status: 'error'; message: string }

export interface Session {
  state: SessionState
  retry: () => void
  start: (displayName: string) => Promise<void>
  rename: (displayName: string) => Promise<void>
}

export const SessionContext = createContext<Session | null>(null)

export function useSession(): Session {
  const session = useContext(SessionContext)
  if (!session) throw new Error('useSession must be used inside SessionProvider')
  return session
}

export function useProfile(): Profile {
  const { state } = useSession()
  if (state.status !== 'ready') throw new Error('useProfile needs a loaded profile')
  return state.profile
}
