import { FunctionsHttpError } from '@supabase/supabase-js'
import type { Client } from './supabase'

/** An error whose message is written for students and is safe to show. */
export class UserMessageError extends Error {}

interface Wording {
  /** Messages by the server's error code. */
  codes: Record<string, string>
  fallback: string
  offline: string
  unreachable: string
}

/** Calls an Edge Function and turns every failure into a message a student can understand. */
export async function callFunction<T>(client: Client, name: string, body: object, wording: Wording): Promise<T> {
  // The library types its error as "any"; narrow it before use.
  const reply: { data: T | null; error: unknown } = await client.functions.invoke<T>(name, { body })
  const { data, error } = reply
  if (!error && data) return data
  if (error instanceof FunctionsHttpError) {
    const details: unknown = await (error.context as Response).json().catch(() => null)
    const code = typeof details === 'object' && details && 'error' in details ? String(details.error) : ''
    throw new UserMessageError(wording.codes[code] ?? wording.fallback)
  }
  throw new UserMessageError(navigator.onLine ? wording.unreachable : wording.offline)
}
