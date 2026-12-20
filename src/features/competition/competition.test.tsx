import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { ServicesContext, type Services } from '@/app/services'
import type { CompetitionStore, RankRow, Standing } from './competition'
import { CompetitionPage } from './CompetitionPage'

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
      <ServicesContext value={{ competition } as Services}>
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
    const mine = await screen.findByRole('row', { name: /Ali \(you\)/ })
    expect(within(mine).getByText('100')).toBeVisible()
    expect(screen.getAllByRole('cell', { name: '2' }).length).toBeGreaterThanOrEqual(2)
    expect(screen.getByText('Place 2 of 3')).toBeVisible()
    expect(screen.getByText('200 XP to reach place 1')).toBeVisible()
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
