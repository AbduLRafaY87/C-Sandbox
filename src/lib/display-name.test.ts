import { describe, expect, it } from 'vitest'
import { parseDisplayName } from './display-name'

describe('parseDisplayName', () => {
  it('trims and collapses whitespace', () => {
    expect(parseDisplayName('  Abdul \t  Rafay ')).toEqual({ ok: true, name: 'Abdul Rafay' })
  })
  it('keeps names in any script', () => {
    expect(parseDisplayName('عبد الرافع')).toEqual({ ok: true, name: 'عبد الرافع' })
  })
  it.each(['', '   ', '\u200B\u200B\u200B', '\u0000\u0007', '\u202E'])('rejects an empty or invisible name %j', (value) => {
    expect(parseDisplayName(value).ok).toBe(false)
  })
  it('strips characters that disguise a name', () => {
    expect(parseDisplayName('Ra\u202Efay\u200B')).toEqual({ ok: true, name: 'Rafay' })
  })
  it('enforces 2 to 24 characters, counting emoji once', () => {
    expect(parseDisplayName('A').ok).toBe(false)
    expect(parseDisplayName('a'.repeat(24)).ok).toBe(true)
    expect(parseDisplayName('a'.repeat(25)).ok).toBe(false)
    expect(parseDisplayName('🙂'.repeat(24)).ok).toBe(true)
  })
})
