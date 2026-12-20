import { Button } from './Button'
import { Notice } from './Notice'

export function LoadStatus({ message, label, onRetry }: { message?: string; label: string; onRetry: () => void }) {
  if (!message) return <p role="status">{label}</p>
  return (
    <Notice tone="error" title={message}>
      <Button variant="quiet" onClick={onRetry}>
        Try again
      </Button>
    </Notice>
  )
}
