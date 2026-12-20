import { STATUS_LABEL, type TopicStatus } from './learning'

const STYLE: Record<TopicStatus, string> = {
  new: 'border-line-strong text-muted',
  learning: 'border-info text-info',
  practice: 'border-gold bg-gold-tint text-gold-deep',
  strong: 'border-success bg-success-tint text-success',
}

export function StatusTag({ status }: { status: TopicStatus }) {
  return (
    <span className={`inline-block rounded-full border px-2.5 text-sm font-semibold whitespace-nowrap ${STYLE[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  )
}
