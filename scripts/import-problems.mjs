// Turns the private authoring files (data/private/authoring/*.txt) into problem folders.
//   node scripts/import-problems.mjs [file ...]
// Test files list inputs only. Expected outputs come from running the reference solution under GCC, while the
// samples are written by hand, so "npm run problems:verify" can catch a solution and a sample that disagree.
//
// Format:  === C004 | minutes | why it has this difficulty
//          @objective @statement @input @output @rules @sample @hints @starter @solution @harness @tests
//          @milestones @rubric @editorial
// @sample is "input >>> output" with >>> on its own line. @tests are separated by --- lines; "--- 2" starts a
// test for rubric part 2. @rubric lines are "points | title".
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { COMPILER_FLAGS } from '../supabase/functions/_shared/compiler.ts'
import { loadBlueprint } from './blueprint.mjs'
import { STUDENT_CODE } from './problem-content.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const authoring = path.join(root, 'data/private/authoring')
const files = process.argv.length > 2 ? process.argv.slice(2) : readdirSync(authoring).filter((f) => f.endsWith('.txt')).sort()
const { blueprint } = loadBlueprint(root)
const DEFAULT_STARTER = '#include <stdio.h>\n\nint main()\n{\n    // Write your program here\n\n    return 0;\n}\n'

const withNewline = (s) => (s === '' ? '' : `${s.replace(/\n+$/, '')}\n`)
const lines = (s) => (s ?? '').split('\n').map((l) => l.trim()).filter(Boolean)

function parse(text, file) {
  return text.replace(/\r\n/g, '\n').split(/^=== /m).slice(1).map((chunk) => {
    const [head, ...rest] = chunk.split('\n')
    const [id, minutes, difficultyReason] = head.split('|').map((s) => s.trim())
    const sections = []
    for (const line of rest) {
      const match = /^@([a-z]+)$/.exec(line)
      if (match) sections.push({ name: match[1], body: [] })
      else if (sections.length) sections.at(-1).body.push(line)
      else if (line.trim()) throw new Error(`${file} ${id}: text before the first section`)
    }
    const all = (name) => sections.filter((s) => s.name === name).map((s) => s.body.join('\n').replace(/^\n+|\s+$/g, ''))
    const one = (name) => all(name)[0]
    const samples = all('sample').map((s) => {
      const [input, output] = `\n${s}\n`.split('\n>>>\n')
      if (output === undefined) throw new Error(`${id}: sample has no >>> line`)
      return { input: withNewline(input.replace(/^\n/, '')), output: withNewline(output) }
    })
    const tests = []
    if (one('tests') !== undefined) {
      let part = null
      let body = []
      const flush = () => tests.push({ input: withNewline(body.join('\n')), ...(part && { part }) })
      const testLines = one('tests').split('\n')
      const first = /^---(?: (\d+))?$/.exec(testLines[0])
      if (first) { part = first[1] ? Number(first[1]) : null; testLines.shift() }
      for (const line of testLines) {
        const match = /^---(?: (\d+))?$/.exec(line)
        if (match) { flush(); body = []; part = match[1] ? Number(match[1]) : part } else body.push(line)
      }
      flush()
    }
    return { id, minutes: Number(minutes), difficultyReason, one, samples, tests }
  })
}

const items = files.flatMap((f) => parse(readFileSync(path.join(authoring, path.basename(f)), 'utf8'), f))
const modeOf = (id) => blueprint.find((p) => p.id === id)?.mode ?? 'program'
const dir = mkdtempSync(path.join(tmpdir(), 'csandbox-'))
const script = ['cd /tmp']
for (const p of items) {
  const isTrace = modeOf(p.id) === 'trace'
  const code = isTrace ? p.one('starter') : p.one('solution')
  if (!code) throw new Error(`${p.id}: no ${isTrace ? 'starter' : 'solution'}`)
  const harness = p.one('harness')
  writeFileSync(path.join(dir, `${p.id}.c`), `${harness ? harness.replace(STUDENT_CODE, () => code) : code}\n`)
  script.push(`gcc ${COMPILER_FLAGS.c} -o ${p.id} /src/${p.id}.c 2>${p.id}.log || { echo "@@fail ${p.id}"; cat ${p.id}.log; }`)
  const tests = isTrace ? [{ input: '' }] : p.tests
  tests.forEach((t, i) => {
    writeFileSync(path.join(dir, `${p.id}.${i}.in`), t.input)
    script.push(`echo "@@out ${p.id} ${i} $(timeout 5 ./${p.id} </src/${p.id}.${i}.in | base64 -w0) \${PIPESTATUS[0]}"`)
  })
}
writeFileSync(path.join(dir, 'run.sh'), script.join('\n'))
const run = spawnSync('docker', ['run', '--rm', '--network', 'none', '-v', `${dir}:/src:ro`, 'gcc:14', 'bash', '/src/run.sh'], { encoding: 'utf8', maxBuffer: 1e8 })
rmSync(dir, { recursive: true, force: true })
if (run.status !== 0 || run.stdout.includes('@@fail')) {
  console.error(run.stderr || run.stdout.split('\n').filter((l) => !l.startsWith('@@out')).join('\n'))
  process.exit(1)
}
const outputs = new Map(run.stdout.split('\n').filter((l) => l.startsWith('@@out')).map((l) => {
  const [, id, i, data] = l.split(' ')
  return [`${id} ${i}`, Buffer.from(data ?? '', 'base64').toString()]
}))

const put = (base, name, content) => {
  mkdirSync(base, { recursive: true })
  writeFileSync(path.join(base, name), content)
}
for (const p of items) {
  const pub = path.join(root, 'data/curriculum/problems', p.id)
  const key = path.join(root, 'data/private/problems', p.id)
  if (existsSync(key)) rmSync(key, { recursive: true })
  const rubric = lines(p.one('rubric')).map((l) => {
    const [points, title] = l.split('|').map((s) => s.trim())
    return { points: Number(points), title }
  })
  put(pub, 'problem.json', `${JSON.stringify({
    objective: p.one('objective'),
    minutes: p.minutes,
    difficultyReason: p.difficultyReason,
    statement: p.one('statement'),
    input: p.one('input'),
    output: p.one('output'),
    constraints: lines(p.one('rules')),
    samples: p.samples,
    hints: lines(p.one('hints')),
    ...(rubric.length && { rubric, milestones: lines(p.one('milestones')) }),
  }, null, 2)}\n`)
  put(pub, 'starter.c', withNewline(p.one('starter') ?? DEFAULT_STARTER))
  put(key, 'editorial.md', withNewline(p.one('editorial') ?? ''))
  if (modeOf(p.id) === 'trace') put(key, 'answer.txt', outputs.get(`${p.id} 0`))
  else {
    put(key, 'solution.c', withNewline(p.one('solution')))
    put(key, 'tests.json', `${JSON.stringify(p.tests.map((t, i) => ({ ...t, output: outputs.get(`${p.id} ${i}`) })), null, 2)}\n`)
    if (p.one('harness')) put(key, 'harness.c', withNewline(p.one('harness')))
  }
}
console.log(`Imported ${items.length} problems, ${items.reduce((n, p) => n + p.tests.length, 0)} hidden tests.`)
