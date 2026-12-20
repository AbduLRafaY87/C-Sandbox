import { Sparkles } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { LogoMark } from '@/components/Logo'
import { useAssistant } from '@/features/ai-assistant/assistant-context'
import { AccountMenu } from './AccountMenu'
import { DESTINATIONS } from './navigation'

export function ApplicationNavbar() {
  const { setOpen } = useAssistant()
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/playground" className="group flex items-center gap-2 rounded-control lg:w-56">
          <LogoMark className="size-9 transition-transform duration-300 ease-spring group-hover:-rotate-6" />
          <span className="leading-none">
            <span className="mb-0 block font-display text-lg font-extrabold tracking-tight">C-Sandbox</span>
            <span className="block text-xs whitespace-nowrap text-muted">By Abdul Rafay Chatriwala</span>
          </span>
        </Link>
        <DesktopNavigation />
        <div className="flex items-center justify-end gap-2 lg:w-56">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex min-h-11 items-center gap-2 rounded-control px-3 font-semibold transition hover:bg-brand-tint hover:text-brand active:scale-[0.97]"
          >
            <Sparkles aria-hidden="true" className="size-4.5 text-brand" />
            <span className="whitespace-nowrap max-sm:sr-only">Ask AI</span>
          </button>
          <AccountMenu />
        </div>
      </div>
    </header>
  )
}

/** The active page is marked by one pill that slides between the links. */
function DesktopNavigation() {
  const { pathname } = useLocation()
  const nav = useRef<HTMLElement>(null)
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null)

  useLayoutEffect(() => {
    const element = nav.current
    if (!element) return
    const measure = () => {
      const active = element.querySelector<HTMLElement>('[aria-current=page]')
      setPill(active && active.offsetWidth > 0 ? { left: active.offsetLeft, width: active.offsetWidth } : null)
    }
    measure()
    if (typeof ResizeObserver !== 'function') return
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [pathname])

  return (
    <nav ref={nav} aria-label="Main" className="relative hidden items-center rounded-2xl bg-sunken p-1 lg:flex">
      {pill && (
        <span
          aria-hidden="true"
          className="absolute inset-y-1 left-0 rounded-xl bg-surface shadow-lift transition-[transform,width] duration-350 ease-out-soft"
          style={{ transform: `translateX(${pill.left}px)`, width: pill.width }}
        />
      )}
      {DESTINATIONS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className="group relative z-1 flex min-h-10 items-center gap-2 rounded-xl px-3 text-[0.95rem] font-semibold whitespace-nowrap text-muted transition-colors duration-200 hover:text-ink aria-[current=page]:text-brand xl:px-4"
        >
          <Icon
            aria-hidden="true"
            className="size-4.5 transition-transform duration-300 ease-spring group-hover:-translate-y-0.5"
          />
          {label}
        </NavLink>
      ))}
    </nav>
  )
}
