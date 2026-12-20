import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { ServicesContext, type Services } from '@/app/services'
import { completionOf, type LearningStore, type Lesson, type Topic, type TopicStatus } from './learning'
import { LearningPage } from './LearningPage'
import { LessonPage } from './LessonPage'
import { recommend } from './recommend'

const topic = (slug: string, status: TopicStatus = 'new', commonProblem: string | null = null): Topic => ({
  slug, name: `Topic ${slug}`, summary: 'Summary.', sources: ['L03:22-25'], status, solved: 1, total: 5, commonProblem,
})
const lesson: Lesson = {
  slug: 'a', minutes: 9, objectives: ['Do a thing'], explanation: '### Heading\nText.', syntax: 'switch (x) {}',
  exampleCode: 'int main() {}', exampleInput: '7', exampleOutput: 'Weekend', steps: ['First.'], mistakes: [{ title: 'Oops', text: 'Fix `it`.' }],
  checks: [{ question: 'How many?', options: ['One', 'Two'], answer: 1, explanation: 'Because two.' }],
}

function open(path: string, topics: Topic[], over: Partial<LearningStore> = {}) {
  const learning: LearningStore = {
    labs: () => Promise.resolve([{ number: 3, title: 'Introduction to C', topics }]),
    lesson: (slug) => Promise.resolve(slug === 'a' ? lesson : null),
    practice: () => Promise.resolve([{ id: 'C028', title: 'Calculator', difficulty: 'easy' }, { id: 'C029', title: 'Seasons', difficulty: 'easy' }]),
    ...over,
  }
  const progress = { load: () => Promise.resolve({ byProblem: { C028: { solved: true, attempts: 1 } }, xp: 50 }) }
  render(
    <MemoryRouter initialEntries={[path]}>
      <ServicesContext value={{ learning, progress } as unknown as Services}>
        <Routes>
          <Route path="/learning" element={<LearningPage />} />
          <Route path="/learning/:slug" element={<LessonPage />} />
        </Routes>
      </ServicesContext>
    </MemoryRouter>,
  )
  return userEvent.setup()
}

describe('recommend', () => {
  it('puts a topic that gives trouble first, and says why', () => {
    const pick = recommend([topic('a', 'strong'), topic('b', 'learning'), topic('c', 'practice', 'compile_error')])
    expect(pick?.topic.slug).toBe('c')
    expect(pick?.reason).toMatch(/did not compile/)
    expect(recommend([topic('c', 'practice')])?.reason).toBe('A little more practice here will help.')
  })
  it('then continues a started topic, then opens the next new one', () => {
    expect(recommend([topic('a'), topic('b', 'learning')])?.topic.slug).toBe('b')
    expect(recommend([topic('a', 'strong'), topic('b')])?.reason).toMatch(/next topic/)
    expect(recommend([topic('a')])?.reason).toMatch(/where the course begins/)
    expect(recommend([topic('a', 'strong')])).toBeNull()
  })
})

describe('learning page', () => {
  it('tells not started, in progress and completed apart', () => {
    expect(completionOf({ ...topic('a'), solved: 0 })).toBe('new')
    expect(completionOf({ ...topic('a', 'practice'), solved: 0 })).toBe('progress')
    expect(completionOf({ ...topic('a', 'strong'), solved: 5 })).toBe('completed')
  })
  it('suggests a topic and shows how each one is going', async () => {
    open('/learning', [topic('a', 'practice'), topic('b')])
    const suggestion = await screen.findByRole('region', { name: 'Topic a' })
    expect(within(suggestion).getByRole('link', { name: 'Open the lesson' })).toHaveAttribute('href', '/learning/a')
    expect(screen.getByText('Needs practice')).toBeVisible()
    expect(screen.getAllByText('1 of 5 solved')).toHaveLength(2)
  })
  it('offers a retry when topics fail to load', async () => {
    open('/learning', [], { labs: () => Promise.reject(new Error()) })
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeVisible()
  })
})

describe('lesson page', () => {
  it('shows the lesson with its source, practice and runnable example', async () => {
    open('/learning/a', [topic('a'), topic('b')])
    expect(await screen.findByRole('heading', { name: 'Topic a', level: 1 })).toBeVisible()
    expect(screen.getByText('Based on Lab 3, pages 22–25.')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Try it yourself' })).toHaveAttribute('href', '/playground/scratch?lesson=a')
    expect(screen.getByRole('link', { name: /Calculator\s*Solved/ })).toBeVisible()
    expect(screen.getByRole('link', { name: 'Next lesson: Topic b' })).toBeVisible()
  })
  it('lets a student try again before explaining the answer', async () => {
    const user = open('/learning/a', [topic('a')])
    await user.click(await screen.findByRole('radio', { name: 'One' }))
    expect(screen.getByText(/Not this one/)).toBeVisible()
    expect(screen.queryByText(/Because two/)).toBeNull()
    await user.click(screen.getByRole('radio', { name: 'Two' }))
    expect(screen.getByText(/Because two/)).toBeVisible()
  })
  it('does not offer to run a plan', async () => {
    open('/learning/a', [topic('a')], { lesson: () => Promise.resolve({ ...lesson, exampleOutput: null }) })
    await screen.findByRole('heading', { name: 'Worked example' })
    expect(screen.queryByRole('link', { name: 'Try it yourself' })).toBeNull()
  })
  it('explains an unknown lesson', async () => {
    open('/learning/nope', [topic('a')])
    expect(await screen.findByRole('heading', { name: "There's no lesson here" })).toBeVisible()
  })
})
