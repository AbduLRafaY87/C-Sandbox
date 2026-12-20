import { createContext, useContext } from 'react'
import type { CompetitionStore } from '@/features/competition/competition'
import type { LoadTopics } from '@/features/learning/topics'
import type { Judge } from '@/features/playground/judge'
import type { ProgressStore } from '@/features/playground/progress'
import type { ProblemStore } from '@/features/playground/problems'

export interface Services {
  loadTopics: LoadTopics
  problems: ProblemStore
  progress: ProgressStore
  judge: Judge
  competition: CompetitionStore
}

export const ServicesContext = createContext<Services | null>(null)

export function useServices(): Services {
  const services = useContext(ServicesContext)
  if (!services) throw new Error('useServices must be used inside ServicesContext')
  return services
}
