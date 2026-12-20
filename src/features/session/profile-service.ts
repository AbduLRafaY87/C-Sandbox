import type { Client } from '@/lib/supabase'

export interface Profile {
  displayName: string
  avatarSeed: string
  createdAt: string
  isGuest: boolean
  /** The site owner has hidden this name from the rankings. */
  nameHidden: boolean
}

export interface ProfileService {
  /** The saved profile for this browser's session, or null when the student is new here. */
  restore(): Promise<Profile | null>
  /** Starts an anonymous session if needed, then saves the profile. */
  create(displayName: string): Promise<Profile>
  rename(displayName: string): Promise<Profile>
}

const COLUMNS = 'display_name, avatar_seed, created_at, name_hidden'
const UNIQUE_VIOLATION = '23505'
const FOREIGN_KEY_VIOLATION = '23503'

interface Row {
  display_name: string
  avatar_seed: string
  created_at: string
  name_hidden: boolean
}

const toProfile = (row: Row, isGuest: boolean): Profile => ({
  displayName: row.display_name,
  avatarSeed: row.avatar_seed,
  createdAt: row.created_at,
  isGuest,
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
    if (!error) return toProfile(data, user.is_anonymous ?? false)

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
    return toProfile(data, user.is_anonymous ?? false)
  }

  return {
    async restore() {
      const user = await currentUser()
      if (!user) return null
      const { data, error } = await client.from('profiles').select(COLUMNS).eq('id', user.id).maybeSingle()
      if (error) throw error
      return data ? toProfile(data, user.is_anonymous ?? false) : null
    },
    create: (displayName) => create(displayName),
    rename,
  }
}

/** A short, safe message. Provider details are never shown to students. */
export function describeError(error: unknown): string {
  if (!navigator.onLine) return 'You appear to be offline. Check your connection and try again.'
  const status = typeof error === 'object' && error && 'status' in error ? error.status : undefined
  if (status === 429) return 'Too many new sign-ins from this network right now. Wait a few minutes and try again.'
  return 'We could not reach the server. Please try again.'
}
