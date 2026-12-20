/** Request plumbing shared by every function: CORS, size limits, JSON, and safe error replies. */
export class HttpError extends Error {
  readonly status: number
  readonly code: string
  constructor(status: number, code: string) {
    super(code)
    this.status = status
    this.code = code
  }
}

const MAX_BODY = 128 * 1024
// Any origin may call: requests are authorised by a bearer token, never by cookies.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })

export type Body = Record<string, unknown>

/** `translate` turns a known error into a safe reply. Anything unknown becomes a plain 500. */
export function createHandler(
  log: (message: string) => void,
  translate: (error: unknown) => HttpError | null,
  work: (body: Body, request: Request) => Promise<unknown>,
) {
  return async (request: Request): Promise<Response> => {
    if (request.method === 'OPTIONS') return new Response('ok', { headers: CORS })
    try {
      if (request.method !== 'POST') throw new HttpError(405, 'method_not_allowed')
      const raw = await request.text()
      if (raw.length > MAX_BODY) throw new HttpError(413, 'too_large')
      let body: unknown
      try {
        body = JSON.parse(raw)
      } catch {
        throw new HttpError(400, 'invalid_request')
      }
      if (typeof body !== 'object' || body === null || Array.isArray(body)) throw new HttpError(400, 'invalid_request')
      return json(200, await work(body as Body, request))
    } catch (error) {
      const known = error instanceof HttpError ? error : translate(error)
      if (known) return json(known.status, { error: known.code })
      log(`unexpected: ${error instanceof Error ? error.message : 'unknown error'}`)
      return json(500, { error: 'server_error' })
    }
  }
}

/** Reads an optional text field and checks its size in bytes. */
export function readText(body: Body, field: string, max: number): string {
  const value = body[field] ?? ''
  if (typeof value !== 'string' || value.includes('\0')) throw new HttpError(400, 'invalid_request')
  if (new TextEncoder().encode(value).length > max) throw new HttpError(413, 'too_large')
  return value
}

export const PROBLEM_ID = /^[CB]\d{3}$/
