// Parses data/curriculum/blueprint.txt. Validation lives in build-curriculum.mjs.
import { readFileSync } from 'node:fs'
import path from 'node:path'

const list = (s) => s.split(',').map((x) => x.trim()).filter(Boolean)

export function loadBlueprint(root) {
  const read = (p) => readFileSync(path.join(root, p), 'utf8').replace(/\r\n/g, '\n')
  const topics = JSON.parse(read('data/curriculum/topics.json'))
  const blueprint = read('data/curriculum/blueprint.txt')
    .split('\n')
    .filter((line) => line.trim() && !line.startsWith('#'))
    .map((line, i) => {
      const cells = line.split('|').map((c) => c.trim())
      const [title, topic, secondary = '', mode, level, sources = ''] = cells
      const id = `C${String(i + 1).padStart(3, '0')}`
      return { id, columns: cells.length, title, topic, secondary: list(secondary), mode, level, sources: list(sources) }
    })
  // Challenges become ordinary problem records after the 100 practice problems.
  const challenges = JSON.parse(read('data/curriculum/challenges.json'))
  const challengePlans = challenges.map((c) => ({
    id: c.id, title: c.title, topic: c.topics[0], secondary: c.topics.slice(1), mode: 'program', level: 'A', sources: c.sources,
  }))
  return { topics, challenges, blueprint, plans: [...blueprint, ...challengePlans], languageOf: (slug) => topics.find((t) => t.slug === slug)?.lang }
}
