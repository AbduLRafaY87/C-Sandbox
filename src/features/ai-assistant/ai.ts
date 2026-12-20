import { callFunction } from '@/lib/functions'
import type { Client } from '@/lib/supabase'

export type ProviderName = 'openai' | 'gemini'
export type Mode = 'hint' | 'concept' | 'error' | 'review' | 'steps'

export interface Connection {
  provider: ProviderName
  /** The last four characters of the key. */
  hint: string
  savedAt: string
}
export interface ChatTurn {
  role: 'student' | 'assistant'
  text: string
}
export interface Question {
  mode: Mode
  question: string
  problemId?: string
  topic?: string
  source?: string
  result?: string
  history: ChatTurn[]
}
export interface AiStore {
  /** Safe facts about the saved key, or null. The key itself can never be read back. */
  connection(): Promise<Connection | null>
  test(provider: ProviderName, apiKey: string): Promise<void>
  save(provider: ProviderName, apiKey: string): Promise<void>
  disconnect(): Promise<void>
  ask(question: Question): Promise<{ text: string; cut: boolean }>
}

export const PROVIDERS: Record<ProviderName, { name: string; keysUrl: string; keysLabel: string; note: string }> = {
  gemini: {
    name: 'Google Gemini',
    keysUrl: 'https://aistudio.google.com/apikey',
    keysLabel: 'Google AI Studio',
    note: "On Google's free tier, Google may use what you send to improve its products. On the paid tier it does not.",
  },
  openai: {
    name: 'OpenAI',
    keysUrl: 'https://platform.openai.com/api-keys',
    keysLabel: 'the OpenAI platform',
    note: 'OpenAI needs prepaid credit. A ChatGPT subscription does not include it.',
  },
}

const WORDING = {
  codes: {
    not_signed_in: 'Your session has ended. Reload the page, then try again.',
    rate_limited: "That's a lot of requests in a short time. Wait a moment, then try again.",
    too_large: 'That is too long to send. Shorten your question or your code.',
    ai_key_format: "That doesn't look like a complete API key. Copy it again from your provider.",
    ai_invalid_key: 'Your provider did not accept this key. Check that it is complete, active and for the right provider.',
    ai_not_allowed: 'Your provider knows this key but does not allow it to be used here. Check its permissions and your region.',
    ai_no_credit: 'Your provider account has no credit left, or has reached its spending limit.',
    ai_rate_limited: 'Your provider says you have reached a limit for now. Wait a little, or check the quota of your account.',
    ai_blocked: 'The AI provider declined to answer that. Try asking in a different way.',
    ai_model_missing: 'The AI model this site uses is not available to your account. Please tell the site owner.',
    ai_unavailable: 'The AI provider is not answering right now. Please try again in a moment.',
    ai_not_configured: "The AI companion isn't set up on this site yet.",
    ai_no_key: 'Connect an API key first.',
    ai_key_unreadable: 'Your saved key can no longer be read. Please enter it again in your profile.',
  } as Record<string, string>,
  fallback: 'Something went wrong on our side. Please try again.',
  offline: 'You appear to be offline. Check your connection and try again.',
  unreachable: 'We could not reach the server. Please try again.',
}

export function createAiStore(client: Client): AiStore {
  const saveKey = async (provider: ProviderName, apiKey: string, testOnly: boolean) => {
    await callFunction(client, 'save-ai-credential', { provider, apiKey, testOnly }, WORDING)
  }
  return {
    async connection() {
      const { data, error } = await client.rpc('my_ai_key').maybeSingle()
      if (error) throw error
      return data && { provider: data.provider as ProviderName, hint: data.key_hint, savedAt: data.updated_at }
    },
    test: (provider, apiKey) => saveKey(provider, apiKey, true),
    save: (provider, apiKey) => saveKey(provider, apiKey, false),
    async disconnect() {
      const { error } = await client.rpc('delete_my_ai_key')
      if (error) throw error
    },
    ask: (question) => callFunction(client, 'ai-chat', question, WORDING),
  }
}
