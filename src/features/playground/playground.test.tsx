import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ServicesContext } from '@/app/services'
import { SessionContext } from '@/features/session/session-context'
import { UserMessageError } from '@/lib/functions'
import { describeRun, describeSubmit } from './feedback'
import type { Judge, RunResult, SubmitResult } from './judge'
import { PlaygroundPage } from './PlaygroundPage'
import { ProblemPage } from './ProblemPage'
import type { Problem } from './problems'
import type { Progress } from './progress'

// CodeMirror needs real layout, so tests use a plain text area with the same contract.
vi.mock('./CodeEditor', async () => {
  const { useImperativeHandle, useState } = await import('react')
  return {
    default: function FakeEditor({ ref, initialCode, label, readOnly, onChange }: import('./CodeEditor').Props) {
      const [value, setValue] = useState(initialCode)
      const set = (code: string) => {
        setValue(code)
        onChange?.(code)
      }
      useImperativeHandle(ref, () => ({ replace: set, selection: () => '' }))
      return <textarea aria-label={label} readOnly={readOnly} value={value} onChange={(e) => set(e.target.value)} />
    },
  }
})

const problem = (over: Partial<Problem> = {}): Problem => ({
  id: 'C003', title: 'Rectangle', mode: 'program', difficulty: 'easy', language: 'c', minutes: 8,
  topic: { slug: 'input-output', name: 'Input and output', position: 5 },
  objective: '', statement: 'Use `%lf` here.', inputFormat: 'Two numbers.', outputFormat: 'The area.', constraints: [],
  samples: [{ input: '5 4\n', output: 'Area: 20.00\n' }], starterCode: 'START', hints: ['Small hint', 'Big hint'], sources: ['L03:26'],
  milestones: [], rubric: [], ...over,
})
const ran = (over: Partial<RunResult> = {}): RunResult => ({
  outcome: 'ok', stdout: 'Area: 20.00\n', stderr: '', compilerOutput: '', clipped: false, exitCode: 0, signal: null, timeMs: 2, ...over,
})
const ALL = [problem(), problem({ id: 'C010', title: 'Trace it', mode: 'trace', difficulty: 'intermediate', samples: [], starterCode: 'printf("3");' }),
  problem({ id: 'B001', title: 'Planner', difficulty: 'advanced', milestones: ['Step one'], rubric: [{ title: 'Ordinary weeks', points: 300 }] })]
const SAVED = { saved: true, xpAwarded: 0, firstSolve: false }

function open(path: string, judge: Partial<Judge> = {}, student = 'student-a', progress: Progress = { byProblem: {}, xp: 0 }) {
  const mocks = { run: vi.fn<Judge['run']>(() => Promise.resolve(ran())), submit: vi.fn<Judge['submit']>(), ...judge }
  const services = {
    learning: { labs: () => Promise.resolve([]), lesson: () => Promise.resolve(null), practice: () => Promise.resolve([]) },
    problems: { list: () => Promise.resolve(ALL), get: (id: string) => Promise.resolve(ALL.find((p) => p.id === id) ?? null) },
    progress: { load: () => Promise.resolve(progress), explanation: () => Promise.resolve('Saved explanation.') },
    ai: { connection: () => Promise.resolve(null), test: vi.fn(), save: vi.fn(), disconnect: vi.fn(), ask: vi.fn() },
    competition: {
      ranking: () => Promise.resolve({ rows: [], standing: { xp: 0, place: null, students: 0, nextPlace: null, gap: null } }),
      records: () => Promise.resolve({ practiceDays: 0, longestRun: 0, bestWeekXp: 0 }),
      achievements: () => Promise.resolve([]),
      badgesFrom: () => Promise.resolve(['first-solve', 'a-badge-this-version-does-not-know']),
    },
    judge: mocks,
  }
  const profile = { displayName: 'Rafay', avatarSeed: student, createdAt: '', isGuest: true, email: null, nameHidden: false }
  const session = { state: { status: 'ready' as const, profile }, retry: vi.fn(), start: vi.fn(), rename: vi.fn(), email: null }
  const view = render(
    <MemoryRouter initialEntries={[path]}>
      <SessionContext value={session}>
        <ServicesContext value={services}>
          <Routes>
            <Route path="/playground" element={<PlaygroundPage />} />
            <Route path="/playground/:id" element={<ProblemPage />} />
          </Routes>
        </ServicesContext>
      </SessionContext>
    </MemoryRouter>,
  )
  return { ...mocks, view, user: userEvent.setup() }
}
const editor = () => screen.findByLabelText<HTMLTextAreaElement>('Code editor')
const result = () => screen.getByRole('status', { name: 'Result' })

beforeEach(() => localStorage.clear())

describe('library', () => {
  it('searches and filters, and can be cleared', async () => {
    const { user } = open('/playground')
    await user.type(await screen.findByLabelText('Search'), 'trace')
    expect(screen.queryByRole('link', { name: /Rectangle/ })).toBeNull()
    await user.selectOptions(screen.getByLabelText('Difficulty'), 'easy')
    await user.click(screen.getByRole('button', { name: 'Clear search and filters' }))
    expect(screen.getByRole('link', { name: /Rectangle/ })).toBeVisible()
  })

  it('counts practice problems and challenges separately, from saved progress', async () => {
    const progress = { byProblem: { C003: { solved: true, attempts: 2 }, C010: { solved: false, attempts: 1 } }, xp: 50 }
    const { user } = open('/playground', {}, 'student-a', progress)
    expect(await screen.findByRole('progressbar')).toHaveAttribute('aria-valuenow', '1')
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuemax', '2')
    expect(screen.getByText('Big challenges', { selector: 'dt' }).parentElement).toHaveTextContent('0 of 1')
    expect(screen.getByText('50 XP')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Continue C010' })).toBeVisible()
    await user.selectOptions(screen.getByLabelText('Progress'), 'solved')
    expect(screen.getByText('Rectangle')).toBeVisible()
    expect(screen.queryByRole('link', { name: /Trace it/ })).toBeNull()
  })
})

describe('workspace', () => {
  it('runs the typed code with the sample input and compares the output', async () => {
    const { user, run } = open('/playground/C003')
    await user.type(await editor(), '!')
    await user.click(screen.getByRole('button', { name: 'Run' }))
    expect(await within(result()).findByText('Your output matches the sample')).toBeVisible()
    expect(run).toHaveBeenCalledExactlyOnceWith({ problemId: 'C003', language: 'c', source: 'START!', stdin: '5 4\n' })
  })

  it('shows the editorial only when it arrives with an accepted answer', async () => {
    const accepted: SubmitResult = { verdict: 'accepted', passed: 6, total: 6, unit: 'tests', editorial: 'Because **maths**.', saved: true, xpAwarded: 50, firstSolve: true }
    const { user } = open('/playground/C003', { submit: () => Promise.resolve(accepted) })
    await editor()
    expect(screen.queryByText('How it works')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Submit' }))
    expect(await screen.findByText('Accepted: all 6 hidden tests passed')).toBeVisible()
    expect(screen.getByText('How it works')).toBeVisible()
    expect(screen.getByText(/You earned/)).toHaveTextContent(/50 XP$/)
    expect(await screen.findByText('New badge: First solve')).toBeVisible()
    expect(within(result()).getByRole('link', { name: 'Next: Trace it' })).toBeVisible()
  })

  it('does not claim XP for a repeat, and admits when a result was not saved', async () => {
    const replies: SubmitResult[] = [
      { verdict: 'accepted', passed: 1, total: 1, unit: 'tests', ...SAVED },
      { verdict: 'accepted', passed: 1, total: 1, unit: 'tests', saved: false },
    ]
    const { user } = open('/playground/C003', { submit: () => Promise.resolve(replies.shift()!) })
    await editor()
    await user.click(screen.getByRole('button', { name: 'Submit' }))
    expect(await screen.findByText(/adds no more XP/)).toBeVisible()
    expect(screen.queryByText(/New badge/)).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Submit' }))
    expect(await screen.findByText(/couldn't save this result/)).toBeVisible()
    expect(screen.queryByText(/You earned/)).toBeNull()
  })

  it('lets a student reread the explanation of a solved problem only', async () => {
    const first = open('/playground/C003')
    await editor()
    expect(screen.queryByRole('button', { name: 'Show the explanation' })).toBeNull()
    first.view.unmount()
    const { user } = open('/playground/C003', {}, 'student-a', { byProblem: { C003: { solved: true, attempts: 1 } }, xp: 50 })
    await user.click(await screen.findByRole('button', { name: 'Show the explanation' }))
    expect(await screen.findByText('Saved explanation.')).toBeVisible()
  })

  it('shows the steps, marking and results by part for a challenge', async () => {
    const parts = [{ title: 'Ordinary weeks', points: 300, passed: 1, total: 2 }]
    const { user } = open('/playground/B001', { submit: () => Promise.resolve({ verdict: 'wrong_answer', passed: 1, total: 2, unit: 'tests', parts, ...SAVED }) })
    expect(await screen.findByText('Step one')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Submit' }))
    expect(await screen.findByRole('row', { name: /Ordinary weeks 1 of 2 tests/ })).toBeVisible()
  })

  it('never shows success when the runner fails, and allows another try', async () => {
    const { user } = open('/playground/C003', { submit: () => Promise.reject(new UserMessageError('Runner is down. Nothing was checked.')) })
    await editor()
    await user.click(screen.getByRole('button', { name: 'Submit' }))
    expect(await within(result()).findByText(/Nothing was checked/)).toBeVisible()
    expect(screen.queryByText(/Accepted/)).toBeNull()
    expect(screen.getByRole('button', { name: 'Submit' })).toBeEnabled()
  })

  it('blocks a second submission while one is being checked', async () => {
    const submit = vi.fn<Judge['submit']>(() => new Promise(() => {}))
    const { user } = open('/playground/C003', { submit })
    await editor()
    await user.dblClick(screen.getByRole('button', { name: 'Submit' }))
    expect(submit).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Run' })).toBeDisabled()
  })

  it('keeps a draft per student, and can reset and undo', async () => {
    const first = open('/playground/C003')
    await first.user.type(await editor(), ' mine')
    first.view.unmount()

    const other = open('/playground/C003', {}, 'student-b')
    expect(await editor()).toHaveValue('START')
    other.view.unmount()

    const { user } = open('/playground/C003')
    expect(await editor()).toHaveValue('START mine')
    await user.click(screen.getByRole('button', { name: 'Reset code' }))
    expect(await editor()).toHaveValue('START')
    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(await editor()).toHaveValue('START mine')
  })

  it('asks for a prediction in a trace problem and never offers to run it', async () => {
    const submit = vi.fn<Judge['submit']>(() => Promise.resolve({ verdict: 'wrong_answer', passed: 2, total: 5, unit: 'lines', ...SAVED }))
    const { user } = open('/playground/C010', { submit })
    await user.type(await screen.findByLabelText('What does it print?'), '3')
    expect(screen.queryByRole('button', { name: 'Run' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Check my answer' }))
    expect(await screen.findByText('2 of 5 lines match')).toBeVisible()
    expect(submit).toHaveBeenCalledWith({ problemId: 'C010', source: '3' })
  })

  it('reveals hints one at a time', async () => {
    const { user } = open('/playground/C003')
    await user.click(await screen.findByRole('button', { name: /Show a hint/ }))
    expect(screen.getByText('Small hint')).toBeVisible()
    expect(screen.queryByText('Big hint')).toBeNull()
  })

  it('explains a problem that does not exist', async () => {
    open('/playground/C099')
    await waitFor(() => expect(screen.getByRole('heading', { name: /no problem here yet/ })).toBeVisible())
  })
})

describe('feedback', () => {
  it('explains common crashes', () => {
    expect(describeRun(ran({ outcome: 'runtime_error', signal: 11, exitCode: 139 }), undefined).advice).toContain('&')
    expect(describeRun(ran({ outcome: 'runtime_error', signal: 8, exitCode: 136 }), undefined).title).toContain('divided by zero')
    expect(describeRun(ran({ outcome: 'runtime_error', exitCode: 3 }), undefined).title).toContain('exit code 3')
  })
  it('is encouraging only when the student really is close', () => {
    const wrong = (passed: number) => describeSubmit({ verdict: 'wrong_answer', passed, total: 10, unit: 'tests', ...SAVED }).title
    expect(wrong(7)).toBe("You're close: 7 of 10 tests passed")
    expect(wrong(1)).toBe('Not yet: 1 of 10 tests passed')
  })
})
