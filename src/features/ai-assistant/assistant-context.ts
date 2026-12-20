import { createContext, useContext, useEffect, useEffectEvent } from 'react'

/** What the open page can tell the tutor. Code and results are read only when the student asks something. */
export interface AssistantPage {
  /** Named in the panel, so the student knows what it can see. */
  title?: string
  problemId?: string
  topic?: string
  hasCode: boolean
  read: () => { source: string; result: string }
}
export interface Assistant {
  open: boolean
  setOpen: (open: boolean) => void
  page: AssistantPage | null
  setPage: (page: AssistantPage | null) => void
}

export const AssistantContext = createContext<Assistant | null>(null)

export function useAssistant(): Assistant {
  const assistant = useContext(AssistantContext)
  if (!assistant) throw new Error('useAssistant must be used inside AssistantProvider')
  return assistant
}

/** Registers the current page with the tutor for as long as it is on screen. */
export function useAssistantPage({ title, problemId, topic, hasCode, read }: AssistantPage) {
  // Optional, so that a page can be shown and tested without the tutor.
  const setPage = useContext(AssistantContext)?.setPage
  const latest = useEffectEvent(() => read())
  useEffect(() => {
    if (!setPage) return
    setPage({ title, problemId, topic, hasCode, read: () => latest() })
    return () => setPage(null)
  }, [setPage, title, problemId, topic, hasCode])
}
