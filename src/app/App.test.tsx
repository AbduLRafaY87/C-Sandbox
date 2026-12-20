import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { Lab } from '@/features/learning/topics'
import type { Profile, ProfileService } from '@/features/session/profile-service'
import { SessionProvider } from '@/features/session/SessionProvider'
import { App } from './App'
import { ServicesContext, type Services } from './services'

const profile = (displayName: string): Profile => ({
  displayName,
  avatarSeed: 'abcdef0123',
  createdAt: '2026-12-20T09:00:00Z',
  isGuest: true,
  nameHidden: false,
})

function setup(overrides: Partial<ProfileService> = {}, path = '/', loadTopics = () => Promise.resolve<Lab[]>([])) {
  const services: Services = {
    loadTopics,
    problems: { list: () => Promise.resolve([]), get: () => Promise.resolve(null) },
    progress: { load: () => Promise.resolve({ byProblem: {}, xp: 0 }), explanation: () => Promise.resolve(null) },
    competition: {
      ranking: () => Promise.resolve({ rows: [], standing: { xp: 0, place: null, students: 0, nextPlace: null, gap: null } }),
      records: () => Promise.resolve({ practiceDays: 0, longestRun: 0, bestWeekXp: 0 }),
      achievements: () => Promise.resolve([]),
      badgesFrom: () => Promise.resolve([]),
    },
    judge: { run: vi.fn(), submit: vi.fn() },
  }
  const service = {
    restore: vi.fn(() => Promise.resolve<Profile | null>(null)),
    create: vi.fn((name: string) => Promise.resolve(profile(name))),
    rename: vi.fn((name: string) => Promise.resolve(profile(name))),
    ...overrides,
  }
  render(
    <MemoryRouter initialEntries={[path]}>
      <SessionProvider service={service}>
        <ServicesContext value={services}>
          <App />
        </ServicesContext>
      </SessionProvider>
    </MemoryRouter>,
  )
  return { service, user: userEvent.setup() }
}

beforeAll(() => vi.stubGlobal('scrollTo', vi.fn()))

describe('first visit', () => {
  it('asks for a name, saves the cleaned version and opens the Playground', async () => {
    const { service, user } = setup()
    await user.type(await screen.findByLabelText('What should I call you?'), '  Abdul   Rafay ')
    await user.click(screen.getByRole('button', { name: "Let's start" }))
    expect(await screen.findByRole('heading', { name: /write some C, Abdul Rafay/ })).toBeVisible()
    expect(service.create).toHaveBeenCalledExactlyOnceWith('Abdul Rafay')
  })

  it('explains an invalid name without contacting the server', async () => {
    const { service, user } = setup()
    await screen.findByLabelText('What should I call you?')
    await user.click(screen.getByRole('button', { name: "Let's start" }))
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a name')
    expect(screen.getByRole('textbox')).toHaveFocus()
    expect(service.create).not.toHaveBeenCalled()
  })

  it('keeps the typed name and shows an error when saving fails', async () => {
    const { user } = setup({ create: () => Promise.reject(new Error('secret detail')) })
    await user.type(await screen.findByRole('textbox'), 'Rafay')
    await user.click(screen.getByRole('button', { name: "Let's start" }))
    expect(await screen.findByText(/could not reach the server/)).toBeVisible()
    expect(screen.queryByText(/secret detail/)).toBeNull()
    expect(screen.getByRole('textbox')).toHaveValue('Rafay')
  })
})

describe('returning student', () => {
  it('is not asked for a name again', async () => {
    setup({ restore: () => Promise.resolve(profile('Rafay')) })
    expect(await screen.findByRole('heading', { name: /write some C, Rafay/ })).toBeVisible()
    expect(screen.queryByLabelText('What should I call you?')).toBeNull()
    expect(screen.getByRole('navigation', { name: 'Main' }).querySelectorAll('a')).toHaveLength(3)
  })

  it('can retry when the session cannot be loaded, without being treated as new', async () => {
    const restore = vi.fn<ProfileService['restore']>().mockRejectedValueOnce(new Error()).mockResolvedValue(profile('Rafay'))
    const { user } = setup({ restore })
    await user.click(await screen.findByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('heading', { name: /write some C, Rafay/ })).toBeVisible()
  })

  it('can change their name', async () => {
    const { service, user } = setup({ restore: () => Promise.resolve(profile('Rafay')) }, '/profile')
    const input = await screen.findByLabelText('Your name')
    await user.clear(input)
    await user.type(input, 'Ayesha')
    await user.click(screen.getByRole('button', { name: 'Save name' }))
    expect(await screen.findByText('Name saved.')).toBeVisible()
    expect(service.rename).toHaveBeenCalledWith('Ayesha')
    expect(screen.getByRole('heading', { name: 'Ayesha' })).toBeVisible()
  })
})

describe('learning', () => {
  const restore = () => Promise.resolve(profile('Rafay'))
  it('shows topics with readable manual pages', async () => {
    const topic = { slug: 'switch', name: 'switch statements', summary: 'Choosing.', language: 'c', source_refs: ['L03:22-25'] }
    setup({ restore }, '/learning', () => Promise.resolve([{ number: 3, title: 'Introduction to C', topics: [topic] }]))
    expect(await screen.findByText('switch statements')).toBeVisible()
    expect(screen.getByText('Lab 3, pages 22–25')).toBeVisible()
  })
  it('offers a retry when topics fail to load', async () => {
    setup({ restore }, '/learning', () => Promise.reject(new Error()))
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeVisible()
  })
})
