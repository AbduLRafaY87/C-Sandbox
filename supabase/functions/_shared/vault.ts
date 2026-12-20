// Encrypts students' API keys with AES-256-GCM. The encryption secret never leaves the Edge Function environment.

export interface SealedKey {
  ciphertext: string
  nonce: string
  keyVersion: number
}
export interface Vault {
  seal(plain: string, userId: string, provider: string): Promise<SealedKey>
  /** Throws when the data was changed, or belongs to another user or provider. */
  open(sealed: SealedKey, userId: string, provider: string): Promise<string>
}

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes))
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0))

/**
 * Reads "1:<base64>,2:<base64>". The last entry encrypts new keys, and the others can still decrypt old ones, so
 * a secret can be replaced without asking students to enter their keys again.
 */
export function createVault(setting: string): Vault {
  const secrets = new Map<number, Uint8Array<ArrayBuffer>>()
  let current = 0
  for (const entry of setting.split(',')) {
    const match = /^\s*(\d{1,4}):([A-Za-z0-9+/]+=*)\s*$/.exec(entry)
    const bytes = match && fromBase64(match[2]!)
    if (!match || bytes?.length !== 32) throw new Error('AI_KEY_ENCRYPTION_SECRET must look like "1:<32 bytes in base64>"')
    current = Number(match[1])
    secrets.set(current, bytes)
  }
  if (current < 1) throw new Error('AI_KEY_ENCRYPTION_SECRET versions start at 1')

  const importKey = (version: number) => {
    const secret = secrets.get(version)
    if (!secret) throw new Error(`no encryption secret for version ${version}`)
    return crypto.subtle.importKey('raw', secret, 'AES-GCM', false, ['encrypt', 'decrypt'])
  }
  // Authenticated together with the key: ciphertext copied to another student's row will not decrypt.
  const context = (userId: string, provider: string, version: number) =>
    new TextEncoder().encode(`csandbox:${version}:${provider}:${userId}`)

  return {
    async seal(plain, userId, provider) {
      const nonce = crypto.getRandomValues(new Uint8Array(12))
      const data = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv: nonce, additionalData: context(userId, provider, current) },
        await importKey(current),
        new TextEncoder().encode(plain),
      )
      return { ciphertext: toBase64(new Uint8Array(data)), nonce: toBase64(nonce), keyVersion: current }
    },
    async open({ ciphertext, nonce, keyVersion }, userId, provider) {
      const data = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: fromBase64(nonce), additionalData: context(userId, provider, keyVersion) },
        await importKey(keyVersion),
        fromBase64(ciphertext),
      )
      return new TextDecoder().decode(data)
    },
  }
}
