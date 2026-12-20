import { createContext, useContext } from 'react'
import type { AiStore } from '@/features/ai-assistant/ai'
import type { CompetitionStore } from '@/features/competition/competition'
import type { LearningStore } from '@/features/learning/learning'
import type { Judge } from '@/features/playground/judge'
import type { ProgressStore } from '@/features/playground/progress'
import type { ProblemStore } from '@/features/playground/problems'

export interface Services {
  learning: LearningStore
  problems: ProblemStore
  progress: ProgressStore
  judge: Judge
  competition: CompetitionStore
  ai: AiStore
}

export const ServicesContext = createContext<Services | null>(null)

export function useServices(): Services {
  const services = useContext(ServicesContext)
  if (!services) throw new Error('useServices must be used inside ServicesContext')
  return services
}
