import { Suspense, useEffect, useRef } from 'react'
import { Link, Outlet, useLocation } from 'react-router'
import { AIChatDrawer } from '@/features/ai-assistant/AIChatDrawer'
import { AIChatTrigger } from '@/features/ai-assistant/AIChatTrigger'
import { ErrorBoundary } from './ErrorBoundary'
import { ApplicationNavbar } from './shell/ApplicationNavbar'
import { MobileNavigation } from './shell/MobileNavigation'
import { isWorkspace } from './shell/navigation'

export function Shell() {
  const { pathname, hash } = useLocation()
  const wide = isWorkspace(pathname)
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
    <div className="flex min-h-dvh flex-col pb-18 lg:pb-0">
      <a href="#main" className="sr-only z-30 bg-surface p-3 focus:not-sr-only focus:absolute">
        Skip to content
      </a>
      <ApplicationNavbar />
      <main
        id="main"
        ref={main}
        tabIndex={-1}
        className={`w-full flex-1 outline-none ${wide ? '' : 'mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10'}`}
      >
        <ErrorBoundary resetKey={pathname}>
          <Suspense fallback={<p role="status" className={wide ? 'p-6' : ''}>Loading…</p>}>
            {/* A new key restarts the entrance animation for every page. */}
            <div key={pathname} className="animate-page">
              <Outlet />
            </div>
          </Suspense>
        </ErrorBoundary>
      </main>
      <footer className={`border-t border-line ${wide ? 'lg:hidden' : ''}`}>
        <div className="mx-auto flex max-w-7xl flex-wrap gap-x-6 gap-y-1 px-4 py-6 text-sm text-muted sm:px-6">
          <p>C-Sandbox · GU Tech</p>
          <p>
            Built by{' '}
            <Link to="/developer" className="font-semibold text-ink hover:text-brand">
              Abdul Rafay
            </Link>
          </p>
        </div>
      </footer>
      <AIChatTrigger />
      <AIChatDrawer />
      <MobileNavigation />
    </div>
  )
}
