import { AiError, type AiErrorKind, type AiProvider, type ChatMessage, type ProviderName } from './ai-providers.ts'
import { type Body, createHandler, HttpError, PROBLEM_ID, readText } from './http.ts'
import { buildInstructions, DEFAULT_QUESTION, type Mode, MODES, type PublicProblem } from './tutor.ts'
import type { SealedKey, Vault } from './vault.ts'

export interface StoredKey extends SealedKey {
  provider: ProviderName
}
export interface AiDependencies {
  authenticate: (request: Request) => Promise<string | null>
  allow: (key: string, limit: number, windowSeconds: number) => Promise<boolean>
  /** Null until the encryption secret is configured. */
  vault: Vault | null
  providers: Record<ProviderName, AiProvider>
  saveKey: (userId: string, key: StoredKey & { hint: string }) => Promise<void>
  loadKey: (userId: string) => Promise<StoredKey | null>
  /** Public columns of a published problem. Never the answer key. */
  findProblem: (id: string) => Promise<PublicProblem | null>
  log: (message: string) => void
}

const STATUS: Record<AiErrorKind, [number, string]> = {
  invalid_key: [422, 'ai_invalid_key'],
  not_allowed: [422, 'ai_not_allowed'],
  no_credit: [402, 'ai_no_credit'],
  rate_limited: [429, 'ai_rate_limited'],
  blocked: [422, 'ai_blocked'],
  model_missing: [503, 'ai_model_missing'],
  unavailable: [503, 'ai_unavailable'],
}
const handler = (deps: AiDependencies, work: (body: Body, userId: string) => Promise<unknown>) =>
  createHandler(
    deps.log,
    (error) => {
      if (!(error instanceof AiError)) return null
      deps.log(`ai provider: ${error.message}`)
      return new HttpError(...STATUS[error.kind])
    },
    async (body, request) => {
      const userId = await deps.authenticate(request)
      if (!userId) throw new HttpError(401, 'not_signed_in')
      return work(body, userId)
    },
  )

/** Checks a key with its provider and, unless only testing, stores it encrypted. The key is never sent back. */
export const createSaveKeyHandler = (deps: AiDependencies) =>
  handler(deps, async (body, userId) => {
    // Strict, so that this cannot be used to try out lists of stolen keys.
    if (!(await deps.allow(`ai-key:user:${userId}`, 10, 600))) throw new HttpError(429, 'rate_limited')
    const { provider } = body
    if (provider !== 'openai' && provider !== 'gemini') throw new HttpError(400, 'invalid_request')
    const apiKey = typeof body.apiKey === 'string' ? body.apiKey.trim() : ''
    // Visible ASCII only: anything else cannot be a key, and must not reach a request header.
    if (!/^[\x21-\x7e]{16,400}$/.test(apiKey)) throw new HttpError(400, 'ai_key_format')
    if (!deps.vault) throw new HttpError(503, 'ai_not_configured')

    await deps.providers[provider].check(apiKey)
    if (body.testOnly === true) return { ok: true }
    const sealed = await deps.vault.seal(apiKey, userId, provider)
    await deps.saveKey(userId, { ...sealed, provider, hint: apiKey.slice(-4) })
    return { ok: true, saved: true }
  })

const MAX_TURNS = 10
const MAX_MESSAGE = 4 * 1024

function readHistory(body: Body): ChatMessage[] {
  const { history = [] } = body
  if (!Array.isArray(history)) throw new HttpError(400, 'invalid_request')
  return history.slice(-MAX_TURNS).map((item: unknown) => {
    const turn = (typeof item === 'object' && item !== null ? item : {}) as Body
    if (turn.role !== 'student' && turn.role !== 'assistant') throw new HttpError(400, 'invalid_request')
    return { role: turn.role, text: readText(turn, 'text', MAX_MESSAGE * 3) }
  })
}

/** Answers one question with the student's own key. Nothing from the conversation is stored. */
export const createChatHandler = (deps: AiDependencies) =>
  handler(deps, async (body, userId) => {
    if (!(await deps.allow(`ai-chat:user:${userId}`, 15, 60))) throw new HttpError(429, 'rate_limited')
    const mode = body.mode as Mode
    if (!MODES.includes(mode)) throw new HttpError(400, 'invalid_request')
    const question = readText(body, 'question', MAX_MESSAGE).trim()
    const source = readText(body, 'source', 32 * 1024)
    const result = readText(body, 'result', 8 * 1024)
    const topic = readText(body, 'topic', 200).replace(/\s+/g, ' ')
    const history = readHistory(body)

    let problem: PublicProblem | null = null
    if (body.problemId !== undefined) {
      if (typeof body.problemId !== 'string' || !PROBLEM_ID.test(body.problemId)) throw new HttpError(400, 'invalid_request')
      problem = await deps.findProblem(body.problemId)
    }

    if (!deps.vault) throw new HttpError(503, 'ai_not_configured')
    const stored = await deps.loadKey(userId)
    if (!stored) throw new HttpError(409, 'ai_no_key')
    let apiKey: string
    try {
      apiKey = await deps.vault.open(stored, userId, stored.provider)
    } catch {
      // For example after the encryption secret was replaced without keeping the old one.
      deps.log('ai key could not be decrypted')
      throw new HttpError(409, 'ai_key_unreadable')
    }

    const instructions = buildInstructions({ mode, problem, topic, source, result })
    const messages: ChatMessage[] = [...history, { role: 'student', text: question || DEFAULT_QUESTION[mode] }]
    const reply = await deps.providers[stored.provider].reply(apiKey, instructions, messages)
    return { text: reply.text, cut: reply.cut }
  })
