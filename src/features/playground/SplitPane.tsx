import { useRef, useState, type ReactNode } from 'react'

const KEY = 'csandbox:split'
const MIN = 28
const MAX = 62
const clamp = (value: number) => Math.min(MAX, Math.max(MIN, value))

function stored(): number {
  try {
    return clamp(Number(localStorage.getItem(KEY)) || 40)
  } catch {
    return 40
  }
}

/**
 * Two panes side by side on large screens, with a divider that can be dragged or moved with the arrow keys.
 * On smaller screens the panes are stacked and the divider disappears.
 */
export function SplitPane({ left, right }: { left: ReactNode; right: ReactNode }) {
  const [share, setShare] = useState(stored)
  const frame = useRef<HTMLDivElement>(null)

  function move(next: number) {
    const value = clamp(next)
    setShare(value)
    try {
      localStorage.setItem(KEY, String(Math.round(value)))
    } catch {
      // The layout still works; it is just not remembered.
    }
  }

  return (
    <div
      ref={frame}
      className="flex flex-col gap-3 lg:h-[calc(100dvh-4rem-1px)] lg:flex-row lg:gap-0 lg:p-2.5"
      style={{ ['--split' as string]: `${share}%` }}
    >
      <div className="min-w-0 lg:min-h-0 lg:w-(--split) lg:shrink-0">{left}</div>
      {/* A focusable separator is the standard pattern for a movable divider. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Width of the problem text"
        aria-valuemin={MIN}
        aria-valuemax={MAX}
        aria-valuenow={Math.round(share)}
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === 'ArrowLeft') move(share - 2)
          if (event.key === 'ArrowRight') move(share + 2)
        }}
        onPointerDown={(event) => {
          event.preventDefault()
          event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerMove={(event) => {
          const box = frame.current?.getBoundingClientRect()
          if (box && event.currentTarget.hasPointerCapture(event.pointerId)) move(((event.clientX - box.left) / box.width) * 100)
        }}
        className="group hidden w-2.5 shrink-0 cursor-col-resize touch-none place-items-center lg:grid"
      >
        <span className="h-10 w-1 rounded-full bg-ink/15 transition-all duration-200 group-hover:h-16 group-hover:bg-brand group-active:bg-brand" />
      </div>
      <div className="min-w-0 flex-1 lg:min-h-0">{right}</div>
    </div>
  )
}
