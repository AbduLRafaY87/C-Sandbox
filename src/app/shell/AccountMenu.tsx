import { ChevronDown, Mail, Settings, Sparkles } from 'lucide-react'
import { useRef } from 'react'
import { Link } from 'react-router'
import { Avatar } from '@/components/Avatar'
import { useProfile, useSession } from '@/features/session/session-context'

const item = 'flex min-h-11 items-center gap-3 rounded-control px-3 font-medium transition-colors hover:bg-sunken'

export function AccountMenu() {
  const profile = useProfile()
  const { email } = useSession()
  const menu = useRef<HTMLDivElement>(null)
  const close = () => menu.current?.hidePopover()

  return (
    <>
      <button
        type="button"
        popoverTarget="account-menu"
        className="group flex min-h-11 items-center gap-1.5 rounded-full p-1 transition hover:bg-sunken"
      >
        <span className="sr-only">Account menu for {profile.displayName}</span>
        <Avatar seed={profile.avatarSeed} name={profile.displayName} />
        <ChevronDown aria-hidden="true" className="hidden size-4 text-muted sm:block" />
      </button>
      <div
        ref={menu}
        id="account-menu"
        popover="auto"
        className="menu inset-auto top-17 right-4 m-0 w-72 rounded-card border border-line bg-surface p-2 text-ink shadow-float sm:right-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))]"
      >
        <div className="flex items-center gap-3 px-3 py-3">
          <Avatar seed={profile.avatarSeed} name={profile.displayName} size={44} />
          <div className="min-w-0">
            <p className="truncate font-display font-bold">
              <bdi>{profile.displayName}</bdi>
            </p>
            <p className="truncate text-sm text-muted">{profile.isGuest ? 'Guest account' : profile.email}</p>
          </div>
        </div>
        <ul className="border-t border-line pt-2">
          <li>
            <Link to="/profile" onClick={close} className={item}>
              <Settings aria-hidden="true" className="size-4.5 text-muted" /> Profile and settings
            </Link>
          </li>
          {profile.isGuest && email && (
            <li>
              <Link to="/profile#account" onClick={close} className={item}>
                <Mail aria-hidden="true" className="size-4.5 text-muted" /> Keep my progress
              </Link>
            </li>
          )}
          <li>
            <Link to="/profile#ai" onClick={close} className={item}>
              <Sparkles aria-hidden="true" className="size-4.5 text-muted" /> AI companion settings
            </Link>
          </li>
        </ul>
      </div>
    </>
  )
}
