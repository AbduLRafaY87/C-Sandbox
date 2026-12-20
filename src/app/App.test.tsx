import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { Lab } from '@/features/learning/learning'
import type { Profile, ProfileService } from '@/features/session/profile-service'
import { SessionProvider } from '@/features/session/SessionProvider'
import { App } from './App'
import { ServicesContext, type Services } from './services'

const profile = (displayName: string): Profile => ({
  displayName,
  avatarSeed: 'abcdef0123',
  createdAt: '2026-12-20T09:00:00Z',
  isGuest: true,
  email: null,
  nameHidden: false,
})

function setup(overrides: Partial<ProfileService> = {}, path = '/', emailEnabled = false) {
  const services: Services = {
    learning: { labs: () => Promise.resolve<Lab[]>([]), lesson: () => Promise.resolve(null), practice: () => Promise.resolve([]) },
    problems: { list: () => Promise.resolve([]), get: () => Promise.resolve(null) },
    progress: { load: () => Promise.resolve({ byProblem: {}, xp: 0 }), explanation: () => Promise.resolve(null) },
    ai: { connection: () => Promise.resolve(null), test: vi.fn(), save: vi.fn(), disconnect: vi.fn(), ask: vi.fn() },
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
    requestLink: vi.fn<ProfileService['requestLink']>(() => Promise.resolve()),
    confirmLink: vi.fn<ProfileService['confirmLink']>(() => Promise.resolve()),
    requestSignIn: vi.fn<ProfileService['requestSignIn']>(() => Promise.resolve()),
    confirmSignIn: vi.fn<ProfileService['confirmSignIn']>(() => Promise.resolve()),
    signOut: vi.fn<ProfileService['signOut']>(() => Promise.resolve()),
    ...overrides,
  }
  render(
    <MemoryRouter initialEntries={[path]}>
      <SessionProvider service={service} emailEnabled={emailEnabled}>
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
    // The top bar and the bottom bar; CSS shows one of them at a time.
    const navs = screen.getAllByRole('navigation', { name: 'Main' })
    expect(navs.map((nav) => nav.querySelectorAll('a').length)).toEqual([3, 3])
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

describe('email recovery', () => {
  const linked = { ...profile('Rafay'), isGuest: false, email: 'rafay@example.com' }

  it('is not offered when the site cannot send email', async () => {
    setup()
    await screen.findByLabelText('What should I call you?')
    expect(screen.queryByText('I already linked an email')).toBeNull()
  })

  it('links an email with a code, then shows the account as recoverable', async () => {
    const restore = vi.fn<ProfileService['restore']>().mockResolvedValueOnce(profile('Rafay')).mockResolvedValue(linked)
    const { service, user } = setup({ restore }, '/profile', true)
    await user.type(await screen.findByLabelText('Email address'), 'not an email')
    await user.click(screen.getByRole('button', { name: 'Email me a code' }))
    expect(screen.getByText(/complete email address/)).toBeVisible()
    expect(service.requestLink).not.toHaveBeenCalled()

    await user.clear(screen.getByLabelText('Email address'))
    await user.type(screen.getByLabelText('Email address'), 'rafay@example.com')
    await user.click(screen.getByRole('button', { name: 'Email me a code' }))
    await user.type(await screen.findByLabelText(/Code sent to/), '123 456')
    await user.click(screen.getByRole('button', { name: 'Link this email' }))
    expect(service.confirmLink).toHaveBeenCalledWith('rafay@example.com', '123456')
    expect(await screen.findByRole('button', { name: 'Sign out on this device' })).toBeVisible()
  })

  it('brings a returning student back to their own profile', async () => {
    const restore = vi.fn<ProfileService['restore']>().mockResolvedValueOnce(null).mockResolvedValue(linked)
    const { service, user } = setup({ restore }, '/', true)
    await user.click(await screen.findByRole('button', { name: 'I already linked an email' }))
    await user.type(screen.getByLabelText('Email address'), 'rafay@example.com')
    await user.click(screen.getByRole('button', { name: 'Email me a code' }))
    // The same words are shown whether or not the account exists.
    expect(await screen.findByText(/If this address is linked to an account/)).toBeVisible()
    await user.type(screen.getByLabelText(/Code sent to/), '654321')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('heading', { name: /write some C, Rafay/ })).toBeVisible()
    expect(service.create).not.toHaveBeenCalled()
  })
})
