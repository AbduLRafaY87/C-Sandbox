// Parses and validates data/curriculum/lessons/*.txt.
//   === topic-slug | minutes      then @objectives @explain @syntax @example @input @output @steps @mistakes @check
// A mistake is "title | explanation". A check is a question, options starting with "- " (or "* " for the right
// one), and an explanation starting with "> ". An example without @output is a plan, not a program.
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

const trim = (s) => s.replace(/^\n+|\s+$/g, '')
const list = (s) => s.split('\n').map((l) => l.trim()).filter(Boolean)

export function loadLessons(root, topics, fail) {
  const dir = path.join(root, 'data/curriculum/lessons')
  const lessons = readdirSync(dir).filter((f) => f.endsWith('.txt')).sort().flatMap((file) =>
    readFileSync(path.join(dir, file), 'utf8').replace(/\r\n/g, '\n').split(/^=== /m).slice(1).map((chunk) => parse(chunk, fail)))

  const order = topics.map((t) => t.slug)
  if (lessons.map((l) => l.slug).join() !== order.join()) fail(`lessons must match the topics in order: ${order.join(', ')}`)
  return lessons
}

function parse(chunk, fail) {
  const [head, ...rest] = chunk.split('\n')
  const [slug, minutes] = head.split('|').map((s) => s.trim())
  const sections = []
  for (const line of rest) {
    const name = /^@([a-z]+)$/.exec(line)?.[1]
    if (name) sections.push([name, []])
    else sections.at(-1)?.[1].push(line)
  }
  const all = (name) => sections.filter(([n]) => n === name).map(([, body]) => trim(body.join('\n')))
  const one = (name) => all(name)[0] ?? null
  const lesson = {
    slug,
    minutes: Number(minutes),
    objectives: list(one('objectives') ?? ''),
    explanation: one('explain') ?? '',
    syntax: one('syntax') ?? '',
    example: `${one('example') ?? ''}\n`,
    input: one('input'),
    output: one('output'),
    steps: list(one('steps') ?? ''),
    mistakes: list(one('mistakes') ?? '').map((l) => {
      const [title, ...text] = l.split(' | ')
      if (!text.length) fail(`lesson ${slug}: mistake "${title}" has no explanation`)
      return { title, text: text.join(' | ') }
    }),
    checks: all('check').map((body) => {
      const lines = body.split('\n')
      const options = lines.filter((l) => /^[-*] /.test(l))
      const answers = options.flatMap((l, i) => (l.startsWith('* ') ? [i] : []))
      const explanation = lines.filter((l) => l.startsWith('> ')).map((l) => l.slice(2)).join(' ')
      const question = lines.filter((l) => !/^[-*>] /.test(l)).join('\n').trim()
      if (answers.length !== 1 || options.length < 2 || !explanation || !question) fail(`lesson ${slug}: a check is incomplete: ${question}`)
      return { question, options: options.map((l) => l.slice(2)), answer: answers[0], explanation }
    }),
  }
  const { objectives, explanation, syntax, steps, mistakes, checks } = lesson
  if (!(lesson.minutes >= 1 && lesson.minutes <= 30) || objectives.length < 2 || !explanation || !syntax || !lesson.example.trim() || steps.length < 3 || mistakes.length < 2 || checks.length < 2)
    fail(`lesson ${slug}: a section is missing or too short`)
  if (lesson.example.includes('int main') !== Boolean(lesson.output)) fail(`lesson ${slug}: programs, and only programs, need @output`)
  return lesson
}
