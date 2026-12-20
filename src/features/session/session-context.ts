import { createContext, useContext } from 'react'
import type { Profile, ProfileService } from './profile-service'

export type SessionState =
  | { status: 'loading' }
  | { status: 'new' }
  | { status: 'ready'; profile: Profile }
  | { status: 'error'; message: string }

/** Each step that changes who is signed in also reloads the profile. */
export type EmailActions = Pick<
  ProfileService,
  'requestLink' | 'confirmLink' | 'requestSignIn' | 'confirmSignIn' | 'signOut'
>

export interface Session {
  state: SessionState
  retry: () => void
  start: (displayName: string) => Promise<void>
  rename: (displayName: string) => Promise<void>
  /** Email linking and sign-in. Null when this site has no email service. */
  email: EmailActions | null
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
