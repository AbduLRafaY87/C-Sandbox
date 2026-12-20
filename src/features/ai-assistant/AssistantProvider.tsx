import { useMemo, useState, type ReactNode } from 'react'
import { AssistantContext, type AssistantPage } from './assistant-context'

export function AssistantProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState<AssistantPage | null>(null)
  const value = useMemo(() => ({ open, setOpen, page, setPage }), [open, page])
  return <AssistantContext value={value}>{children}</AssistantContext>
}
