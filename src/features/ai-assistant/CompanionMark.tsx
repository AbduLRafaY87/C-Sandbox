import { Sparkles } from 'lucide-react'

export function CompanionMark({ size = 'size-10' }: { size?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`grid ${size} shrink-0 place-items-center rounded-2xl bg-linear-to-br from-brand to-brand-deep text-white`}
    >
      <Sparkles className="size-1/2" />
    </span>
  )
}
