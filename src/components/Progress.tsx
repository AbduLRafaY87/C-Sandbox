import type { ReactNode } from 'react'

interface BarProps {
  value: number
  max: number
  label: string
  className?: string
  tone?: 'brand' | 'gold' | 'success'
}
const FILL = { brand: 'bg-brand', gold: 'bg-gold', success: 'bg-success' }

export function ProgressBar({ value, max, label, className = '', tone = 'brand' }: BarProps) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className={`h-1.5 overflow-hidden rounded-full bg-ink/10 ${className}`}
    >
      <div
        className={`h-full origin-left animate-grow-x rounded-full ${FILL[tone]}`}
        style={{ width: `${max ? Math.min(100, (value / max) * 100) : 0}%` }}
      />
    </div>
  )
}

/** A ring with content in the middle, for the one number that matters most on a page. */
export function ProgressRing({ value, max, label, children }: { value: number; max: number; label: string; children: ReactNode }) {
  const radius = 52
  const length = 2 * Math.PI * radius
  const share = max ? Math.min(1, value / max) : 0
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className="relative size-36 shrink-0"
    >
      <svg viewBox="0 0 120 120" aria-hidden="true" className="size-full -rotate-90">
        <circle cx="60" cy="60" r={radius} fill="none" strokeWidth="8" className="stroke-night-line" />
        {share > 0 && (
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={length}
            strokeDashoffset={length * (1 - share)}
            className="stroke-gold transition-[stroke-dashoffset] duration-1000 ease-out-soft starting:[stroke-dashoffset:327]"
          />
        )}
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">{children}</div>
    </div>
  )
}
