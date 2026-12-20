import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ServicesContext, type Services } from '@/app/services'
import { UserMessageError } from '@/lib/functions'
import type { AiStore, Connection } from './ai'
import { AiSettings } from './AiSettings'
import { useAssistant, useAssistantPage, type AssistantPage } from './assistant-context'
import { AIChatDrawer } from './AIChatDrawer'
import { AssistantProvider } from './AssistantProvider'

const KEY = 'sk-test-SECRET-1234567'
const connected: Connection = { provider: 'gemini', hint: '4567', savedAt: '2026-12-20T09:00:00Z' }

function store(over: Partial<AiStore> = {}) {
  let connection: Connection | null = null
  return {
    connection: vi.fn<AiStore['connection']>(over.connection ?? (() => Promise.resolve(connection))),
    test: vi.fn<AiStore['test']>(over.test ?? (() => Promise.resolve())),
    save: vi.fn<AiStore['save']>(
      over.save ??
        ((provider) => {
          connection = { ...connected, provider }
          return Promise.resolve()
        }),
    ),
    disconnect: vi.fn<AiStore['disconnect']>(() => {
      connection = null
      return Promise.resolve()
    }),
    ask: vi.fn<AiStore['ask']>(over.ask ?? (() => Promise.resolve({ text: 'What does **scanf** need?', cut: false }))),
  }
}
const wrap = (ai: AiStore, children: ReactNode) =>
  render(
    <MemoryRouter>
      <ServicesContext value={{ ai } as unknown as Services}>
        <AssistantProvider>{children}</AssistantProvider>
      </ServicesContext>
    </MemoryRouter>,
  )

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
})

describe('key settings', () => {
  it('needs a provider, tests without saving, then saves and forgets the key', async () => {
    const ai = store()
    const user = userEvent.setup()
    wrap(ai, <AiSettings />)
    const input = await screen.findByLabelText('API key')
    expect(input).toHaveAttribute('type', 'password')
    await user.type(input, KEY)
    await user.click(screen.getByRole('button', { name: 'Save key' }))
    expect(screen.getByText('Choose your AI provider first.')).toBeVisible()

    await user.click(screen.getByRole('radio', { name: 'OpenAI' }))
    await user.click(screen.getByRole('button', { name: 'Test key' }))
    expect(await screen.findByText(/accepts this key. It has not been saved yet/)).toBeVisible()
    expect(ai.save).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Save key' }))
    expect(await screen.findByText('OpenAI is connected')).toBeVisible()
    expect(ai.save).toHaveBeenCalledWith('openai', KEY)
    expect(document.body.innerHTML).not.toContain('SECRET')
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain('SECRET')
  })

  it('explains a refused key and lets the student correct it', async () => {
    const ai = store({ save: () => Promise.reject(new UserMessageError('Your provider did not accept this key.')) })
    const user = userEvent.setup()
    wrap(ai, <AiSettings />)
    await user.type(await screen.findByLabelText('API key'), KEY)
    await user.click(screen.getByRole('radio', { name: 'Google Gemini' }))
    await user.click(screen.getByRole('button', { name: 'Save key' }))
    expect(await screen.findByText('Your provider did not accept this key.')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Save key' })).toBeEnabled()
  })

  it('deletes the key only after a confirmation', async () => {
    const ai = store()
    ai.connection.mockResolvedValueOnce(connected)
    const user = userEvent.setup()
    wrap(ai, <AiSettings />)
    await user.click(await screen.findByRole('button', { name: 'Disconnect' }))
    expect(ai.disconnect).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Delete the key' }))
    expect(await screen.findByLabelText('API key')).toBeVisible()
    expect(ai.disconnect).toHaveBeenCalledOnce()
  })
})

function Page({ page }: { page: AssistantPage }) {
  useAssistantPage(page)
  const { setOpen } = useAssistant()
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Ask AI
      </button>
      <AIChatDrawer />
    </>
  )
}
const problemPage: AssistantPage = { title: 'C003 Rectangle', problemId: 'C003', hasCode: true, read: () => ({ source: 'CODE', result: 'RESULT' }) }

async function openPanel(ai: AiStore, page = problemPage) {
  const user = userEvent.setup()
  wrap(ai, <Page page={page} />)
  await user.click(screen.getByRole('button', { name: 'Ask AI' }))
  return user
}

describe('tutor panel', () => {
  it('invites a student without a key to connect one, and closes with Escape', async () => {
    const user = await openPanel(store())
    expect(await screen.findByRole('link', { name: 'Connect a key' })).toHaveAttribute('href', '/profile#ai')
    screen.getByRole('link', { name: 'Connect a key' }).focus()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'AI coding companion' })).toBeNull()
  })

  it('sends the current code and earlier turns, and shows the answer', async () => {
    const ai = store({ connection: () => Promise.resolve(connected) })
    const user = await openPanel(ai)
    await user.click(await screen.findByRole('button', { name: 'Send' }))
    expect(await screen.findByText('scanf')).toBeVisible()
    expect(ai.ask).toHaveBeenCalledWith({ mode: 'hint', question: '', history: [], source: 'CODE', result: 'RESULT', problemId: 'C003' })

    await user.click(screen.getByRole('radio', { name: 'Review code' }))
    await user.type(screen.getByLabelText('Your question'), 'Is this ok?{Enter}')
    expect(ai.ask).toHaveBeenCalledTimes(2)
    expect(ai.ask.mock.calls[1]![0]).toMatchObject({
      mode: 'review',
      question: 'Is this ok?',
      history: [
        { role: 'student', text: 'Give me a small hint.' },
        { role: 'assistant', text: 'What does **scanf** need?' },
      ],
    })
  })

  it('starts with suggestions that fit the page, and keeps the conversation while closed', async () => {
    const ai = store({ connection: () => Promise.resolve(connected) })
    const user = await openPanel(ai)
    expect(await screen.findByText('Your coding companion is ready.')).toBeVisible()
    expect(screen.getByText('C003 Rectangle')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Help me debug my code' }))
    expect(await screen.findByText('scanf')).toBeVisible()
    expect(ai.ask).toHaveBeenCalledWith(expect.objectContaining({ mode: 'error', question: 'Help me debug my code.', source: 'CODE' }))
    await user.click(screen.getByRole('button', { name: 'Close' }))
    await user.click(screen.getByRole('button', { name: 'Ask AI' }))
    expect(await screen.findByText('scanf')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'New conversation' }))
    expect(screen.queryByText('scanf')).toBeNull()
  })

  it('says what is sent, to whom, and that AI can be wrong', async () => {
    await openPanel(store({ connection: () => Promise.resolve(connected) }))
    expect(await screen.findByText(/AI can be wrong.*code and latest result are sent to Google Gemini/)).toBeVisible()
  })

  it('gives the question back when something fails', async () => {
    const ask = () => Promise.reject(new UserMessageError('Your provider account has no credit left.'))
    const user = await openPanel(store({ connection: () => Promise.resolve(connected), ask }))
    await user.type(await screen.findByLabelText('Your question'), 'Why?{Enter}')
    expect(await screen.findByText('Your provider account has no credit left.')).toBeVisible()
    expect(screen.getByLabelText('Your question')).toHaveValue('Why?')
  })

  it('shows AI text as text, never as HTML', async () => {
    const ask = () => Promise.resolve({ text: '<img src=x onerror=alert(1)> hi', cut: false })
    const user = await openPanel(store({ connection: () => Promise.resolve(connected), ask }))
    await user.click(await screen.findByRole('button', { name: 'Send' }))
    expect(await screen.findByText(/<img src=x/)).toBeVisible()
    expect(document.querySelector('img')).toBeNull()
  })

  it('offers only what fits the page, and asks which concept', async () => {
    const ai = store({ connection: () => Promise.resolve(connected) })
    const user = await openPanel(ai, { hasCode: false, read: () => ({ source: '', result: '' }) })
    expect((await screen.findAllByRole('radio')).length).toBe(1)
    await user.click(screen.getByRole('button', { name: 'Send' }))
    expect(screen.getByText(/Which concept should I explain/)).toBeVisible()
    expect(ai.ask).not.toHaveBeenCalled()
  })
})
