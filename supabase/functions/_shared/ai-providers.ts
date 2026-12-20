// One adapter per AI provider. Checked against the official docs and live error replies on 20 December 2026.

export type ProviderName = 'openai' | 'gemini'
export interface ChatMessage {
  role: 'student' | 'assistant'
  text: string
}
export interface Reply {
  text: string
  /** True when the answer hit the length limit. */
  cut: boolean
}
export interface AiProvider {
  /** Resolves when the provider accepts the key for our model. Uses no tokens. */
  check(apiKey: string): Promise<void>
  reply(apiKey: string, instructions: string, messages: ChatMessage[]): Promise<Reply>
}

export type AiErrorKind = 'invalid_key' | 'not_allowed' | 'no_credit' | 'rate_limited' | 'blocked' | 'model_missing' | 'unavailable'

/**
 * Carries only a kind and an HTTP status. Provider messages are deliberately dropped: OpenAI's "Incorrect API key"
 * message repeats part of the key.
 */
export class AiError extends Error {
  readonly kind: AiErrorKind
  readonly status: number
  constructor(kind: AiErrorKind, status = 0) {
    super(`${kind} (${status})`)
    this.name = 'AiError'
    this.kind = kind
    this.status = status
  }
}

interface Options {
  /** Overrides the default model, for when a provider retires it. */
  model?: string
  fetch?: typeof fetch
}
const TIMEOUT_MS = 45_000
const MAX_TOKENS = 2000

async function call(request: typeof fetch, url: string, init: RequestInit, classify: (status: number, body: unknown) => AiErrorKind) {
  let response: Response
  try {
    response = await request(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) })
  } catch {
    throw new AiError('unavailable')
  }
  const body: unknown = await response.json().catch(() => null)
  if (!response.ok) throw new AiError(classify(response.status, body), response.status)
  return body
}

const kindByStatus = (status: number): AiErrorKind => {
  if (status === 401) return 'invalid_key'
  if (status === 402) return 'no_credit'
  if (status === 403) return 'not_allowed'
  if (status === 404) return 'model_missing'
  if (status === 429) return 'rate_limited'
  return 'unavailable'
}

export function createOpenAi({ model = 'gpt-6-luna', fetch: request = fetch }: Options = {}): AiProvider {
  const headers = (key: string) => ({ Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' })
  const classify = (status: number, body: unknown): AiErrorKind => {
    const error = (body as { error?: { code?: unknown; type?: unknown } } | null)?.error
    const detail = `${String(error?.code)} ${String(error?.type)}`
    if (status === 429 && /insufficient_quota|credit_balance|spend_limit|usage_limit/.test(detail)) return 'no_credit'
    return kindByStatus(status)
  }
  return {
    async check(key) {
      await call(request, `https://api.openai.com/v1/models/${model}`, { headers: headers(key) }, classify)
    },
    async reply(key, instructions, messages) {
      const body = (await call(
        request,
        'https://api.openai.com/v1/responses',
        {
          method: 'POST',
          headers: headers(key),
          body: JSON.stringify({
            model,
            instructions,
            input: messages.map((m) => ({ role: m.role === 'student' ? 'user' : 'assistant', content: m.text })),
            max_output_tokens: MAX_TOKENS,
            reasoning: { effort: 'low' },
            // By default OpenAI keeps responses for 30 days.
            store: false,
          }),
        },
        classify,
      )) as { status?: string; output?: { type: string; content?: { type: string; text?: string }[] }[] } | null
      const parts = (body?.output ?? []).filter((o) => o.type === 'message').flatMap((o) => o.content ?? [])
      const text = parts.filter((p) => p.type === 'output_text').map((p) => p.text ?? '').join('\n').trim()
      if (text) return { text, cut: body?.status === 'incomplete' }
      throw new AiError(parts.some((p) => p.type === 'refusal') ? 'blocked' : 'unavailable', 200)
    },
  }
}

export function createGemini({ model = 'gemini-3.5-flash-lite', fetch: request = fetch }: Options = {}): AiProvider {
  const base = `https://generativelanguage.googleapis.com/v1beta/models/${model}`
  // Google's examples put the key in the URL. The header works too, and URLs end up in logs.
  const headers = (key: string) => ({ 'x-goog-api-key': key, 'Content-Type': 'application/json' })
  const classify = (status: number, body: unknown): AiErrorKind => {
    const details = (body as { error?: { details?: { reason?: unknown }[] } } | null)?.error?.details
    // An invalid key is a 400 here, not a 401.
    if (Array.isArray(details) && details.some((d) => d.reason === 'API_KEY_INVALID')) return 'invalid_key'
    return kindByStatus(status)
  }
  return {
    async check(key) {
      await call(request, base, { headers: headers(key) }, classify)
    },
    async reply(key, instructions, messages) {
      const body = (await call(
        request,
        `${base}:generateContent`,
        {
          method: 'POST',
          headers: headers(key),
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: instructions }] },
            contents: messages.map((m) => ({ role: m.role === 'student' ? 'user' : 'model', parts: [{ text: m.text }] })),
            generationConfig: { maxOutputTokens: MAX_TOKENS, thinkingConfig: { thinkingLevel: 'LOW' } },
          }),
        },
        classify,
      )) as {
        promptFeedback?: { blockReason?: string }
        candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[]
      } | null
      const candidate = body?.candidates?.[0]
      const text = (candidate?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? '').join('').trim()
      if (text) return { text, cut: candidate?.finishReason === 'MAX_TOKENS' }
      const blocked = body?.promptFeedback?.blockReason ?? (candidate?.finishReason && !['STOP', 'MAX_TOKENS'].includes(candidate.finishReason))
      throw new AiError(blocked ? 'blocked' : 'unavailable', 200)
    },
  }
}
