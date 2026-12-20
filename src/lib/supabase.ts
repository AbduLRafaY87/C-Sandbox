import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import { readConfig } from './config'

export const config = readConfig(import.meta.env)

const createTypedClient = (url: string, key: string) => createClient<Database>(url, key)
export type Client = ReturnType<typeof createTypedClient>

/** Null until the project is configured; the app shows a setup screen in that case. */
export const supabase: Client | null = config.ok ? createTypedClient(config.url, config.key) : null
