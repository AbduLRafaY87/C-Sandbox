import { describe, expect, it } from 'vitest'
import { readConfig } from './config'

const url = 'https://example.supabase.co'
const jwt = (role: string) => `h.${btoa(JSON.stringify({ role }))}.s`
const read = (key?: string, at: string | undefined = url) =>
  readConfig({ VITE_SUPABASE_URL: at, VITE_SUPABASE_PUBLISHABLE_KEY: key })

describe('readConfig', () => {
  it('accepts publishable and legacy anon keys', () => {
    expect(read('sb_publishable_x').ok).toBe(true)
    expect(read(jwt('anon')).ok).toBe(true)
  })
  it('refuses secret keys', () => {
    expect(read('sb_secret_x').ok).toBe(false)
    expect(read(jwt('service_role')).ok).toBe(false)
  })
  it('reports missing or malformed settings', () => {
    expect(read(undefined).ok).toBe(false)
    expect(read('sb_publishable_x', 'not a url').ok).toBe(false)
    expect(read('sb_publishable_x', 'javascript:alert(1)').ok).toBe(false)
  })
})
