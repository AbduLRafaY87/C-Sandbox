// Connects the handlers to Supabase, Judge0 and the AI providers. Runs only on Deno; everything testable lives in
// the other files.
import { createClient } from 'npm:@supabase/supabase-js@2.120.1'
import type { AiDependencies } from './ai-handlers.ts'
import { createGemini, createOpenAi } from './ai-providers.ts'
import type { Dependencies } from './handlers.ts'
import { createJudge0Runner } from './judge0.ts'
import { createVault } from './vault.ts'

const env = (name: string) => Deno.env.get(name)?.trim() || undefined

function secretKey(): string {
  const keys = env('SUPABASE_SECRET_KEYS')
  const current = keys ? (JSON.parse(keys) as Record<string, string>).default : undefined
  const key = current ?? env('SUPABASE_SERVICE_ROLE_KEY')
  if (!key) throw new Error('No Supabase secret key is available to this function')
  return key
}

async function digest(value: string) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return Array.from(new Uint8Array(hash).slice(0, 12), (b) => b.toString(16).padStart(2, '0')).join('')
}

const connect = () =>
  createClient(env('SUPABASE_URL')!, secretKey(), { auth: { persistSession: false, autoRefreshToken: false } })

/** Who is calling, how often, and where problems are logged: the same for every function. */
const common = (admin: ReturnType<typeof connect>): Pick<Dependencies, 'authenticate' | 'allow' | 'log'> => ({
  async authenticate(request) {
    const token = /^Bearer (.+)$/i.exec(request.headers.get('Authorization') ?? '')?.[1]
    if (!token) return null
    const { data, error } = await admin.auth.getUser(token)
    return error ? null : data.user.id
  },
  async allow(key, limit, windowSeconds) {
    const { data, error } = await admin.rpc('consume_rate_limit', { p_key: key, p_limit: limit, p_window_seconds: windowSeconds })
    if (error) throw new Error(`rate limit: ${error.message}`)
    return data === true
  },
  log: (message) => console.error(message),
})

export function createDependencies(): Dependencies {
  const admin = connect()
  const url = env('JUDGE0_API_URL')
  const id = (name: string) => Number(env(name)) || undefined

  return {
    ...common(admin),
    async findProblem(problemId) {
      const { data, error } = await admin
        .from('problems')
        .select('id, mode, language, rubric')
        .eq('id', problemId)
        .eq('published', true)
        .maybeSingle()
      if (error) throw new Error(`problem: ${error.message}`)
      return data
    },
    async findKey(problemId) {
      const [key, tests] = await Promise.all([
        admin.from('problem_keys').select('harness, trace_answer, editorial').eq('problem_id', problemId).maybeSingle(),
        admin.from('problem_tests').select('stdin, expected_output, part').eq('problem_id', problemId).order('position'),
      ])
      if (key.error ?? tests.error) throw new Error(`answer key: ${(key.error ?? tests.error)!.message}`)
      if (!key.data) return null
      return {
        harness: key.data.harness,
        traceAnswer: key.data.trace_answer,
        editorial: key.data.editorial,
        tests: tests.data!.map((t) => ({ stdin: t.stdin, expected: t.expected_output, part: t.part })),
      }
    },
    async record(userId, problemId, grade) {
      const { data, error } = await admin
        .rpc('record_submission', {
          p_user: userId,
          p_problem: problemId,
          p_verdict: grade.verdict,
          p_passed: grade.passed,
          p_total: grade.total,
        })
        .single()
      if (error) throw new Error(error.message)
      const row = data as { xp_awarded: number; first_solve: boolean; attempts: number }
      return { xpAwarded: row.xp_awarded, firstSolve: row.first_solve, attempts: row.attempts }
    },
    runner: url
      ? createJudge0Runner({
          url,
          apiKey: env('JUDGE0_API_KEY'),
          authHeader: env('JUDGE0_AUTH_HEADER'),
          languageIds: { c: id('JUDGE0_C_LANGUAGE_ID'), cpp: id('JUDGE0_CPP_LANGUAGE_ID') },
        })
      : null,
    async clientIp(request) {
      const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
      // Store a keyed hash, so the table never holds an address.
      return ip ? await digest(`${secretKey()}:${ip}`) : null
    },
  }
}

export function createAiDependencies(): AiDependencies {
  const admin = connect()
  const setting = env('AI_KEY_ENCRYPTION_SECRET')
  return {
    ...common(admin),
    vault: setting ? createVault(setting) : null,
    providers: {
      openai: createOpenAi({ model: env('AI_OPENAI_MODEL') }),
      gemini: createGemini({ model: env('AI_GEMINI_MODEL') }),
    },
    async saveKey(userId, { provider, ciphertext, nonce, keyVersion, hint }) {
      const { error } = await admin
        .from('ai_provider_credentials')
        .upsert({ user_id: userId, provider, ciphertext, nonce, key_version: keyVersion, key_hint: hint })
      if (error) throw new Error(`save key: ${error.message}`)
    },
    async loadKey(userId) {
      const { data, error } = await admin
        .from('ai_provider_credentials')
        .select('provider, ciphertext, nonce, key_version')
        .eq('user_id', userId)
        .maybeSingle()
      if (error) throw new Error(`load key: ${error.message}`)
      return data && { provider: data.provider, ciphertext: data.ciphertext, nonce: data.nonce, keyVersion: data.key_version }
    },
    async findProblem(id) {
      const { data, error } = await admin
        .from('problems')
        .select('id, title, statement, input_format, output_format, constraints, samples')
        .eq('id', id)
        .eq('published', true)
        .maybeSingle()
      if (error) throw new Error(`problem: ${error.message}`)
      return (
        data && {
          id: data.id,
          title: data.title,
          statement: data.statement,
          inputFormat: data.input_format,
          outputFormat: data.output_format,
          constraints: data.constraints,
          samples: data.samples,
        }
      )
    },
  }
}
