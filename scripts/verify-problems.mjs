// Compiles every lesson example and every reference solution with real GCC (in Docker, offline) and checks it against the samples and
// hidden tests. With --fixed-compiler it uses the settings of OnlineCompiler.io instead of ours. Also proves that each starter does NOT already pass. Needs data/private/ and Docker.
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadBlueprint } from './blueprint.mjs'
import { loadLessons } from './lesson-content.mjs'
import { loadProblemContent, STUDENT_CODE } from './problem-content.mjs'
import { normalizeOutput } from '../supabase/functions/_shared/grading.ts'
import { COMPILER_FLAGS } from '../supabase/functions/_shared/compiler.ts'

// OnlineCompiler.io runs GCC 15 as "gcc -O2 ... -lm", which means C23. GCC 14 accepts the same language with gnu23.
const FLAGS = process.argv.includes('--fixed-compiler') ? { c: '-std=gnu23 -O2 -Wall -Wextra -lm', cpp: '-O2 -Wall -Wextra' } : COMPILER_FLAGS

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const problems = []
const fail = (message) => problems.push(message)
const { topics, plans, languageOf } = loadBlueprint(root)
const { items, hasPrivate } = loadProblemContent(root, plans, languageOf, fail)
if (!hasPrivate) { console.error('data/private/ is missing, so there is nothing to verify.'); process.exit(1) }

const dir = mkdtempSync(path.join(tmpdir(), 'csandbox-'))
const script = ['cd /tmp && mkdir -p out']
const cases = []
const wrap = (p, code) => (p.secret.harness ? p.secret.harness.replace(STUDENT_CODE, () => code) : code)
for (const p of items) {
  const ext = p.language === 'cpp' ? 'cpp' : 'c'
  const compiler = p.language === 'cpp' ? 'g++' : 'gcc'
  const variants = p.mode === 'trace'
    ? [['solution', p.starter, [{ input: '', output: p.secret.answer }]]]
    : [['solution', wrap(p, p.secret.solution), [...p.samples, ...p.secret.tests]], ['starter', wrap(p, p.starter), p.secret.tests]]
  for (const [kind, code, tests] of variants) {
    const base = `${p.id}-${kind}`
    writeFileSync(path.join(dir, `${base}.${ext}`), code)
    script.push(`${compiler} ${FLAGS[p.language]} -o out/${base} /src/${base}.${ext} 2>out/${base}.log; echo "@@compile ${base} $? $(wc -c <out/${base}.log)"`)
    tests.forEach((t, i) => {
      writeFileSync(path.join(dir, `${base}.${i}.in`), t.input)
      script.push(`echo "@@case ${base} ${i} $([ -x out/${base} ] && timeout 5 out/${base} </src/${base}.${i}.in 2>/dev/null | base64 -w0)"`)
      cases.push({ base, i, kind, id: p.id, expected: t.output })
    })
  }
}
// Lesson examples must compile without warnings and print exactly what the lesson says.
const lessons = loadLessons(root, topics, fail).filter((l) => l.output !== null)
for (const l of lessons) {
  const base = `lesson-${l.slug}-solution`
  writeFileSync(path.join(dir, `${base}.c`), l.example)
  writeFileSync(path.join(dir, `${base}.0.in`), l.input ? `${l.input}\n` : '')
  script.push(`gcc ${FLAGS.c} -o out/${base} /src/${base}.c 2>out/${base}.log; echo "@@compile ${base} $? $(wc -c <out/${base}.log)"`)
  script.push(`echo "@@case ${base} 0 $([ -x out/${base} ] && timeout 5 out/${base} </src/${base}.0.in 2>/dev/null | base64 -w0)"`)
  cases.push({ base, i: 0, kind: 'solution', id: `lesson ${l.slug}`, expected: l.output })
}
writeFileSync(path.join(dir, 'run.sh'), script.join('\n'))
const result = spawnSync('docker', ['run', '--rm', '--network', 'none', '--memory', '512m', '-v', `${dir}:/src:ro`, 'gcc:14', 'sh', '/src/run.sh'], { encoding: 'utf8', maxBuffer: 1e8 })
rmSync(dir, { recursive: true, force: true })
if (result.status !== 0) { console.error(result.stderr || result.error); process.exit(1) }

const lines = result.stdout.split('\n')
for (const line of lines.filter((l) => l.startsWith('@@compile') && l.includes('-solution'))) {
  const [, base, code, warnings] = line.split(' ')
  if (code !== '0') fail(`${base}: does not compile`)
  // Trace puzzles may contain code that deserves a warning; that is often their point.
  else if (warnings !== '0' && plans.find((p) => base.startsWith(p.id))?.mode !== 'trace') fail(`${base}: compiles with warnings`)
}
const outputs = new Map(lines.filter((l) => l.startsWith('@@case')).map((l) => {
  const [, base, i, data = ''] = l.split(' ')
  return [`${base} ${i}`, Buffer.from(data, 'base64').toString()]
}))
const starterPassed = new Map()
for (const c of cases) {
  // The same comparison the live grader uses.
  const matches = normalizeOutput(outputs.get(`${c.base} ${c.i}`) ?? '') === normalizeOutput(c.expected)
  if (c.kind === 'solution' && !matches)
    fail(`${c.id} case ${c.i}: expected ${JSON.stringify(c.expected)}, got ${JSON.stringify(outputs.get(`${c.base} ${c.i}`))}`)
  if (c.kind === 'starter') starterPassed.set(c.id, (starterPassed.get(c.id) ?? true) && matches)
}
for (const [id, passed] of starterPassed) if (passed) fail(`${id}: the starter code already passes every test`)

if (problems.length) { console.error(`- ${problems.join('\n- ')}`); process.exit(1) }
console.log(`Verified ${lessons.length} lesson examples and ${items.length} problems, ${cases.filter((c) => c.kind === 'solution').length} solution runs, with GCC 14.`)
