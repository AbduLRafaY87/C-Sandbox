import { NavLink } from 'react-router'
import { DESTINATIONS } from './navigation'

/** Every destination within reach of a thumb. */
export function MobileNavigation() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-line bg-surface/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      {DESTINATIONS.map(({ to, label, icon: Icon, ...item }) => (
        <NavLink
          key={to}
          to={to}
          className="group flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-semibold text-muted aria-[current=page]:text-brand"
        >
          <span className="grid h-7 w-14 place-items-center rounded-full transition-colors duration-300 group-aria-[current=page]:bg-brand-tint group-active:scale-95">
            <Icon aria-hidden="true" className="size-5" />
          </span>
          {'short' in item ? (
            <>
              <span aria-hidden="true">{item.short}</span>
              <span className="sr-only">{label}</span>
            </>
          ) : (
            label
          )}
        </NavLink>
      ))}
    </nav>
  )
}
