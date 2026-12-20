// Loads and validates authored problems. Public text lives in data/curriculum/problems/; tests, solutions,
// harnesses and editorials live in data/private/problems/, which is git-ignored because the repo is public.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

export const STUDENT_CODE = '{{STUDENT_CODE}}'
const text = (file) => readFileSync(file, 'utf8').replace(/\r\n/g, '\n')
const optional = (file) => (existsSync(file) ? text(file) : null)

export function loadProblemContent(root, blueprint, languageOf, fail) {
  const publicDir = path.join(root, 'data/curriculum/problems')
  const privateDir = path.join(root, 'data/private/problems')
  const hasPrivate = existsSync(privateDir)
  const items = readdirSync(publicDir).sort().map((id) => {
    const plan = blueprint.find((p) => p.id === id)
    if (!plan) return fail(`problems/${id}: not in the blueprint`)
    const language = languageOf(plan.topic)
    const ext = language === 'cpp' ? 'cpp' : 'c'
    const at = (...p) => path.join(publicDir, id, ...p)
    const key = (...p) => path.join(privateDir, id, ...p)
    const data = JSON.parse(text(at('problem.json')))
    const problem = { ...plan, ...data, language, starter: text(at(`starter.${ext}`)) }

    for (const field of ['objective', 'difficultyReason', 'statement', 'input', 'output'])
      if (!data[field]?.trim()) fail(`${id}: "${field}" is missing`)
    if (!(data.minutes >= 1 && data.minutes <= 60)) fail(`${id}: minutes must be 1 to 60`)
    if (!data.hints?.length) fail(`${id}: at least one hint is required`)
    if (plan.mode === 'trace' ? data.samples.length : !data.samples.length)
      fail(`${id}: trace problems have no samples and every other problem needs one`)
    if (!hasPrivate) return problem

    const secret = {
      solution: optional(key(`solution.${ext}`)),
      harness: optional(key('harness.c')) ?? optional(key('harness.cpp')),
      answer: optional(key('answer.txt')),
      editorial: optional(key('editorial.md')),
      tests: JSON.parse(optional(key('tests.json')) ?? '[]'),
    }
    if (!secret.editorial) fail(`${id}: private editorial.md is missing`)
    if (plan.mode === 'trace') {
      if (!secret.answer) fail(`${id}: private answer.txt is missing`)
    } else {
      if (!secret.solution) fail(`${id}: private solution.${ext} is missing`)
      if (!secret.tests.length) fail(`${id}: private tests.json has no tests`)
    }
    const rubric = data.rubric ?? []
    if (id.startsWith('B')) {
      if (rubric.reduce((sum, part) => sum + part.points, 0) !== 300) fail(`${id}: rubric points must add up to 300`)
      if (!data.milestones?.length) fail(`${id}: milestones are missing`)
      rubric.forEach((part, i) => secret.tests.some((t) => t.part === i + 1) || fail(`${id}: no test for "${part.title}"`))
      if (secret.tests.some((t) => !rubric[(t.part ?? 0) - 1])) fail(`${id}: every test needs a rubric part`)
    } else if (rubric.length) fail(`${id}: only challenges have a rubric`)
    // Judge0 accepts at most 20 submissions in one batch.
    if (secret.tests.length > 20) fail(`${id}: more than 20 tests`)
    if ((plan.mode === 'function') !== Boolean(secret.harness?.includes(STUDENT_CODE)))
      fail(`${id}: function problems, and only those, need a harness containing ${STUDENT_CODE}`)
    return { ...problem, secret }
  })
  return { items: items.filter(Boolean), hasPrivate }
}
