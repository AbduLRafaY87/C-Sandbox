import { Sparkles } from 'lucide-react'
import { useLocation } from 'react-router'
import { isWorkspace } from '@/app/shell/navigation'
import { useAssistant } from './assistant-context'

/** The floating way in. The workspace has its own button next to Run, so nothing ever covers the code. */
export function AIChatTrigger() {
  const { setOpen } = useAssistant()
  const { pathname } = useLocation()
  if (isWorkspace(pathname)) return null
  return (
    <button
      type="button"
      aria-label="Open the AI coding companion"
      onClick={() => setOpen(true)}
      className="group fixed right-4 bottom-21 z-10 flex h-13 items-center rounded-full bg-linear-to-br from-brand to-brand-deep px-3.5 font-semibold sm:h-14 sm:px-4 text-white shadow-float transition duration-300 ease-out-soft hover:-translate-y-1 active:scale-95 lg:right-7 lg:bottom-7"
    >
      <Sparkles aria-hidden="true" className="size-6 transition-transform duration-500 ease-spring group-hover:rotate-12" />
      {/* Opens to the left on hover and keyboard focus. */}
      <span
        aria-hidden="true"
        className="grid grid-cols-[0fr] transition-[grid-template-columns] duration-300 ease-out-soft group-hover:grid-cols-[1fr] group-focus-visible:grid-cols-[1fr]"
      >
        <span className="overflow-hidden whitespace-nowrap">
          <span className="pl-2.5">Need a hand?</span>
        </span>
      </span>
    </button>
  )
}
