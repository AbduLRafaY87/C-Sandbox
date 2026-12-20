export type Config = { ok: true; url: string; key: string } | { ok: false; reason: string }

function legacyRole(key: string): string | null {
  const payload = key.split('.')[1]
  if (!payload) return null
  try {
    const claims: unknown = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')))
    return typeof claims === 'object' && claims && 'role' in claims ? String(claims.role) : null
  } catch {
    return null
  }
}

/** Reads the public Supabase settings, and refuses to run with a server-only key. */
export function readConfig(env: Record<string, string | undefined>): Config {
  const url = env.VITE_SUPABASE_URL?.trim() ?? ''
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? ''
  if (!url || !key) return { ok: false, reason: 'The Supabase URL or publishable key is missing.' }
  if (!URL.canParse(url) || !/^https?:$/.test(new URL(url).protocol))
    return { ok: false, reason: 'VITE_SUPABASE_URL is not a valid web address.' }
  if (key.startsWith('sb_secret_') || legacyRole(key) === 'service_role')
    return { ok: false, reason: 'A secret key is set where the publishable key belongs. Replace it and revoke the secret key.' }
  return { ok: true, url, key }
}
