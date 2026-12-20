import { Info, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'

export function Notice({ tone = 'info', title, children }: { tone?: 'info' | 'error'; title: string; children?: ReactNode }) {
  const error = tone === 'error'
  const Icon = error ? TriangleAlert : Info
  return (
    <div
      role={error ? 'alert' : undefined}
      className={`flex gap-3 rounded-control border p-4 ${error ? 'border-danger bg-danger-tint' : 'border-line bg-surface'}`}
    >
      <Icon aria-hidden="true" className={`mt-0.5 size-5 shrink-0 ${error ? 'text-danger' : 'text-info'}`} />
      <div className="min-w-0 space-y-2">
        <p className="font-semibold">{title}</p>
        {children}
      </div>
    </div>
  )
}
