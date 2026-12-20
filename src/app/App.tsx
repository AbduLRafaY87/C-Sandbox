import { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { AssistantProvider } from '@/features/ai-assistant/AssistantProvider'
import { Onboarding } from '@/features/onboarding/Onboarding'
import { useSession } from '@/features/session/session-context'
import { Shell } from './Shell'
import { ErrorScreen, LoadingScreen } from './StatusScreens'

// Each page is its own download, so the first visit only loads what it needs.
const CompetitionPage = lazy(() => import('@/features/competition/CompetitionPage').then((m) => ({ default: m.CompetitionPage })))
const DeveloperPage = lazy(() => import('@/features/developer/DeveloperPage').then((m) => ({ default: m.DeveloperPage })))
const LearningPage = lazy(() => import('@/features/learning/LearningPage').then((m) => ({ default: m.LearningPage })))
const LessonPage = lazy(() => import('@/features/learning/LessonPage').then((m) => ({ default: m.LessonPage })))
const PlaygroundPage = lazy(() => import('@/features/playground/PlaygroundPage').then((m) => ({ default: m.PlaygroundPage })))
const ProblemPage = lazy(() => import('@/features/playground/ProblemPage').then((m) => ({ default: m.ProblemPage })))
const ScratchPage = lazy(() => import('@/features/playground/ScratchPage').then((m) => ({ default: m.ScratchPage })))
const ProfilePage = lazy(() => import('@/features/profile/ProfilePage').then((m) => ({ default: m.ProfilePage })))

export function App() {
  const { state, retry } = useSession()
  if (state.status === 'loading') return <LoadingScreen />
  if (state.status === 'error') return <ErrorScreen message={state.message} onRetry={retry} />
  if (state.status === 'new') return <Onboarding />

  return (
    <Routes>
      <Route
        element={
          <AssistantProvider>
            <Shell />
          </AssistantProvider>
        }
      >
        <Route path="/playground" element={<PlaygroundPage />} />
        <Route path="/playground/scratch" element={<ScratchPage />} />
        <Route path="/playground/:id" element={<ProblemPage />} />
        <Route path="/competition" element={<CompetitionPage />} />
        <Route path="/learning" element={<LearningPage />} />
        <Route path="/learning/:slug" element={<LessonPage />} />
        <Route path="/developer" element={<DeveloperPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="/playground" replace />} />
      </Route>
    </Routes>
  )
}
