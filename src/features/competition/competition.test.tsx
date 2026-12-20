import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { ServicesContext, type Services } from '@/app/services'
import type { CompetitionStore, RankRow, Standing } from './competition'
import { CompetitionPage } from './CompetitionPage'
import { levelFor } from './levels'

const row = (place: number, name: string, xp: number, isMe = false): RankRow => ({
  place, name, xp, isMe, avatarSeed: name, problems: place, challenges: 0,
})
const none: Standing = { xp: 0, place: null, students: 0, nextPlace: null, gap: null }

function open(over: Partial<CompetitionStore> = {}) {
  const competition: CompetitionStore = {
    ranking: vi.fn<CompetitionStore['ranking']>(() => Promise.resolve({ rows: [], standing: none })),
    records: () => Promise.resolve({ practiceDays: 6, longestRun: 3, bestWeekXp: 450 }),
    achievements: () =>
      Promise.resolve([
        { slug: 'first-solve', progress: 1, goal: 1, earnedAt: '2026-12-20T09:00:00Z' },
        { slug: 'ten-solved', progress: 7, goal: 10, earnedAt: null },
      ]),
    badgesFrom: () => Promise.resolve([]),
    ...over,
  }
  render(
    <MemoryRouter>
      <ServicesContext value={{ competition, progress: { load: () => Promise.resolve({ byProblem: {}, xp: 300 }) } } as unknown as Services}>
        <CompetitionPage />
      </ServicesContext>
    </MemoryRouter>,
  )
  return { competition, user: userEvent.setup() }
}

describe('competition page', () => {
  it('opens on this week and can switch to all time', async () => {
    const ranking = vi.fn<CompetitionStore['ranking']>((period) =>
      Promise.resolve({ rows: [row(1, period === 'week' ? 'Weekly' : 'Forever', 100)], standing: none }),
    )
    const { user } = open({ ranking })
    expect(await screen.findByText('Weekly')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'All time' }))
    expect(await screen.findByText('Forever')).toBeVisible()
    expect(screen.queryByText('Weekly')).toBeNull()
    expect(ranking.mock.calls.map(([p]) => p)).toEqual(['week', 'all'])
  })

  it('marks the student, shows shared places, and states the gap', async () => {
    const rows = [row(1, 'Sara', 300), row(2, 'Ali', 100, true), row(2, 'Dan', 100)]
    open({ ranking: () => Promise.resolve({ rows, standing: { xp: 100, place: 2, students: 3, nextPlace: 1, gap: 200 } }) })
    const podium = await screen.findByRole('list', { name: 'Top three' })
    const steps = within(podium).getAllByRole('listitem')
    expect(steps.map((step) => /Place (\d)/.exec(step.textContent)?.[1])).toEqual(['1', '2', '2'])
    expect(steps[1]).toHaveTextContent(/Ali.*You, .*100 XP/)
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.getByText('Place 2 of 3')).toBeVisible()
    expect(screen.getByText('200 XP to reach place 1')).toBeVisible()
  })

  it('lists everyone below the podium, with the student marked', async () => {
    const rows = [row(1, 'Sara', 300), row(2, 'Ali', 200), row(3, 'Dan', 100), row(9, 'Me', 50, true)]
    open({ ranking: () => Promise.resolve({ rows, standing: { xp: 50, place: 9, students: 9, nextPlace: 8, gap: 10 } }) })
    const mine = await screen.findByRole('row', { name: /Me \(you\)/ })
    expect(within(mine).getByText('50')).toBeVisible()
    expect(screen.getAllByRole('row')).toHaveLength(2)
  })

  it('mentions a climb since the last visit, but never a fall', async () => {
    const at = (place: number) => ({
      ranking: () =>
        Promise.resolve({ rows: [row(place, 'Climber', 50, true)], standing: { xp: 50, place, students: 9, nextPlace: null, gap: null } }),
    })
    open(at(5))
    await screen.findByText('Place 5 of 9')
    expect(screen.queryByText(/since you last looked/)).toBeNull()
    cleanup()
    open(at(3))
    expect(await screen.findByText('Up 2 places since you last looked')).toBeVisible()
    cleanup()
    open(at(6))
    await screen.findByText('Place 6 of 9')
    expect(screen.queryByText(/since you last looked/)).toBeNull()
  })

  it('names the level that the total XP has reached', async () => {
    open()
    expect(await screen.findByRole('region', { name: 'Decision Maker' })).toHaveTextContent('400 XP until Loop Runner')
    expect(levelFor(0).name).toBe('Hello World')
    expect(levelFor(9100).next).toBeNull()
  })

  it('invites rather than shames when there is nothing to show', async () => {
    open()
    expect(await screen.findByText('Nobody has earned XP this week yet.')).toBeVisible()
    expect(screen.getByText('Solve a problem to join this ranking.')).toBeVisible()
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('separates earned badges from progress', async () => {
    open()
    expect(await screen.findByText(/^Earned /)).toBeVisible()
    expect(screen.getByText('7 of 10')).toBeVisible()
    expect(screen.getByText('450 XP')).toBeVisible()
  })

  it('can retry the ranking without losing the badges', async () => {
    const ranking = vi.fn<CompetitionStore['ranking']>().mockRejectedValueOnce(new Error()).mockResolvedValue({ rows: [row(1, 'Sara', 50)], standing: none })
    const { user } = open({ ranking })
    await user.click(await screen.findByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Sara')).toBeVisible()
    expect(screen.getByText('First solve')).toBeVisible()
  })
})
