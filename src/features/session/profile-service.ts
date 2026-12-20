import type { User } from '@supabase/supabase-js'
import { UserMessageError } from '@/lib/functions'
import type { Client } from '@/lib/supabase'

export interface Profile {
  displayName: string
  avatarSeed: string
  createdAt: string
  isGuest: boolean
  /** The linked address, shown only to its owner. Null for guests. */
  email: string | null
  /** The site owner has hidden this name from the rankings. */
  nameHidden: boolean
}

export interface ProfileService {
  /** The saved profile for this browser's session, or null when the student is new here. */
  restore: () => Promise<Profile | null>
  /** Starts an anonymous session if needed, then saves the profile. */
  create: (displayName: string) => Promise<Profile>
  rename: (displayName: string) => Promise<Profile>
  /** Emails a code that proves the guest owns this address. */
  requestLink: (email: string) => Promise<void>
  confirmLink: (email: string, code: string) => Promise<void>
  /** Emails a sign-in code. It does not reveal whether an account exists. */
  requestSignIn: (email: string) => Promise<void>
  confirmSignIn: (email: string, code: string) => Promise<void>
  signOut: () => Promise<void>
}

const COLUMNS = 'display_name, avatar_seed, created_at, name_hidden'
const UNIQUE_VIOLATION = '23505'
const FOREIGN_KEY_VIOLATION = '23503'

/** Supabase error codes a student can do something about. */
const AUTH_MESSAGES: Record<string, string> = {
  email_exists: 'This email already belongs to another C-Sandbox account. Two accounts cannot be merged.',
  email_address_invalid: 'That email address does not look right. Please check it.',
  validation_failed: 'That email address does not look right. Please check it.',
  over_email_send_rate_limit: 'Too many codes were sent. Wait a few minutes, then try again.',
  over_request_rate_limit: 'Too many tries. Wait a few minutes, then try again.',
  otp_expired: 'That code is wrong or has expired. Check it, or ask for a new one.',
}
function authError(error: unknown): unknown {
  const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : ''
  const message = AUTH_MESSAGES[code]
  return message ? new UserMessageError(message) : error
}

interface Row {
  display_name: string
  avatar_seed: string
  created_at: string
  name_hidden: boolean
}

const toProfile = (row: Row, user: User): Profile => ({
  displayName: row.display_name,
  avatarSeed: row.avatar_seed,
  createdAt: row.created_at,
  isGuest: user.is_anonymous ?? false,
  email: user.email || null,
  nameHidden: row.name_hidden,
})

export function createProfileService(client: Client): ProfileService {
  async function currentUser() {
    const { data, error } = await client.auth.getSession()
    if (error) throw error
    return data.session?.user ?? null
  }

  async function create(displayName: string, mayRetry = true): Promise<Profile> {
    let user = await currentUser()
    if (!user) {
      const { data, error } = await client.auth.signInAnonymously()
      if (error) throw error
      user = data.user
      if (!user) throw new Error('Sign-in returned no user.')
    }
    const { data, error } = await client
      .from('profiles')
      .insert({ id: user.id, display_name: displayName })
      .select(COLUMNS)
      .single()
    if (!error) return toProfile(data, user)

    // Another tab, or a retry after a lost response, already created it.
    if (error.code === UNIQUE_VIOLATION) return rename(displayName)
    // The stored session belongs to an account that no longer exists: start a fresh one, once.
    if (error.code === FOREIGN_KEY_VIOLATION && mayRetry) {
      await client.auth.signOut({ scope: 'local' })
      return create(displayName, false)
    }
    throw error
  }

  async function rename(displayName: string): Promise<Profile> {
    const user = await currentUser()
    if (!user) throw new Error('Your session has ended. Reload the page to continue.')
    const { data, error } = await client
      .from('profiles')
      .update({ display_name: displayName })
      .eq('id', user.id)
      .select(COLUMNS)
      .single()
    if (error) throw error
    return toProfile(data, user)
  }

  return {
    async restore() {
      const user = await currentUser()
      if (!user) return null
      const { data, error } = await client.from('profiles').select(COLUMNS).eq('id', user.id).maybeSingle()
      if (error) throw error
      return data ? toProfile(data, user) : null
    },
    create: (displayName) => create(displayName),
    rename,
    async requestLink(email) {
      const { error } = await client.auth.updateUser({ email })
      if (error) throw authError(error)
    },
    async confirmLink(email, code) {
      const { error } = await client.auth.verifyOtp({ email, token: code, type: 'email_change' })
      if (error) throw authError(error)
      // The old token still says "anonymous" until it is replaced.
      const refreshed = await client.auth.refreshSession()
      if (refreshed.error) throw authError(refreshed.error)
    },
    async requestSignIn(email) {
      const { error } = await client.auth.signInWithOtp({ email, options: { shouldCreateUser: false } })
      // "No such account" must look the same as success, or anyone could test who is registered.
      if (error && error.code !== 'otp_disabled') throw authError(error)
    },
    async confirmSignIn(email, code) {
      const { error } = await client.auth.verifyOtp({ email, token: code, type: 'email' })
      if (error) throw authError(error)
    },
    async signOut() {
      // Only this browser. Other devices stay signed in.
      const { error } = await client.auth.signOut({ scope: 'local' })
      if (error) throw error
    },
  }
}

/** A short, safe message. Provider details are never shown to students. */
export function describeError(error: unknown): string {
  if (error instanceof UserMessageError) return error.message
  if (!navigator.onLine) return 'You appear to be offline. Check your connection and try again.'
  const status = typeof error === 'object' && error && 'status' in error ? error.status : undefined
  if (status === 429) return 'Too many new sign-ins from this network right now. Wait a few minutes and try again.'
  return 'We could not reach the server. Please try again.'
}
