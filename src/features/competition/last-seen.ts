import { useEffect, useState } from 'react'
import type { Period } from './competition'

function read(key: string): number | null {
  try {
    const value = localStorage.getItem(key)
    return value === null ? null : Number(value)
  } catch {
    return null
  }
}

/** The value this browser saw on the previous visit, or null. The current value is remembered for the next one. */
export function useLastSeen(name: string, value: number): number | null {
  const key = `csandbox:seen:${name}`
  const [before] = useState(() => read(key))
  useEffect(() => {
    try {
      localStorage.setItem(key, String(value))
    } catch {
      // Without storage there is simply no comparison.
    }
  }, [key, value])
  return before
}

/** Places are only compared within one ranking: a new week, which starts on Monday in Pakistan, starts afresh. */
export function rankingName(period: Period, now = Date.now()): string {
  if (period === 'all') return 'all'
  const days = Math.floor((now + 5 * 3_600_000) / 86_400_000)
  return `week-${Math.floor((days + 3) / 7)}`
}
