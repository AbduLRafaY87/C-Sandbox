// @vitest-environment node
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

interface VercelConfig {
  headers: { source: string; headers: { key: string; value: string }[] }[]
}

it('gives Vercel the same security headers as Netlify and Cloudflare Pages', () => {
  const vercel = JSON.parse(readFileSync('vercel.json', 'utf8')) as VercelConfig
  const fromVercel = vercel.headers.flatMap((rule) => rule.headers.map((h) => `${h.key}: ${h.value}`))
  const fromFile = readFileSync('public/_headers', 'utf8')
    .split('\n')
    .filter((line) => line.startsWith('  '))
    .map((line) => line.trim())
  expect(fromVercel).toEqual(fromFile)
})
