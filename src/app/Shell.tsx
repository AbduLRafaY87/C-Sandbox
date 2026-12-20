import { BookOpen, Sparkles, SquareTerminal, Trophy } from 'lucide-react'
import { Suspense, useEffect, useRef } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { Avatar } from '@/components/Avatar'
import { useAssistant } from '@/features/ai-assistant/assistant-context'
import { AssistantPanel } from '@/features/ai-assistant/AssistantPanel'
import { useProfile } from '@/features/session/session-context'
import { ErrorBoundary } from './ErrorBoundary'

const TABS = [
  { to: '/playground', label: 'Playground', icon: SquareTerminal },
  { to: '/competition', label: 'Competition', icon: Trophy },
  { to: '/learning', label: 'Learning', icon: BookOpen },
]

export function Shell() {
  const profile = useProfile()
  const { pathname, hash } = useLocation()
  const assistant = useAssistant()
  const askButton = useRef<HTMLButtonElement>(null)
  // The workspace fills the window; every other page has a readable width and a footer.
  const wide = /^\/playground\/./.test(pathname)
  const main = useRef<HTMLElement>(null)
  const previousPath = useRef(pathname)

  // Move focus to the new page so keyboard and screen-reader users land in the right place.
  useEffect(() => {
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    main.current?.focus({ preventScroll: true })
    // With a hash, the section itself scrolls into view once it has loaded.
    if (!hash) window.scrollTo(0, 0)
  }, [pathname, hash])

  return (
    <div className="flex min-h-dvh flex-col pb-18 md:pb-0">
      <a href="#main" className="sr-only z-20 bg-surface p-3 focus:not-sr-only focus:absolute">
        Skip to content
      </a>
      <header className="sticky top-0 z-10 border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
          <Link to="/playground" className="font-display text-xl font-bold tracking-tight">
            <span className="text-brand">C</span>-Sandbox
          </Link>
          <nav
            aria-label="Main"
            className="fixed inset-x-0 bottom-0 grid grid-cols-3 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:static md:flex md:h-full md:gap-2 md:border-0 md:pb-0"
          >
            {TABS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className="flex min-h-16 flex-col items-center justify-center gap-0.5 border-t-2 border-transparent text-sm font-semibold text-muted hover:text-ink aria-[current=page]:border-brand aria-[current=page]:text-brand md:h-full md:min-h-0 md:flex-row md:gap-2 md:border-t-0 md:border-b-2 md:px-4 md:text-base"
              >
                <Icon aria-hidden="true" className="size-5" />
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="flex min-w-0 items-center gap-3 sm:gap-5">
            <button
              ref={askButton}
              type="button"
              aria-expanded={assistant.open}
              onClick={() => assistant.setOpen(!assistant.open)}
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 font-semibold whitespace-nowrap hover:text-brand"
            >
              <Sparkles aria-hidden="true" className="size-5" /> Ask AI
            </button>
          <Link
            to="/profile"
            className="flex min-h-11 min-w-0 items-center gap-2.5 font-semibold hover:text-brand"
          >
            <span className="sr-only">Your profile: </span>
            <span className="sr-only truncate lg:not-sr-only lg:max-w-40">{profile.displayName}</span>
            <Avatar seed={profile.avatarSeed} name={profile.displayName} />
          </Link>
          </div>
        </div>
      </header>
      <main
        id="main"
        ref={main}
        tabIndex={-1}
        className={`w-full flex-1 outline-none ${wide ? (assistant.open ? 'xl:pr-104' : '') : 'mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12'}`}
      >
        <ErrorBoundary resetKey={pathname}>
          <Suspense fallback={<p role="status" className={wide ? 'p-6' : ''}>Loading…</p>}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      <AssistantPanel opener={askButton} />
      <footer className={`border-t border-line ${wide ? 'lg:hidden' : ''}`}>
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-x-6 gap-y-1 px-4 py-5 text-sm text-muted sm:px-6">
          <p>C-Sandbox · GU Tech</p>
          <p>
            Built by <span className="font-semibold text-ink">Abdul Rafay</span>
          </p>
        </div>
      </footer>
    </div>
  )
}
