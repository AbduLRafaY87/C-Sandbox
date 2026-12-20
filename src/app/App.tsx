import { Navigate, Route, Routes } from 'react-router'
import { AssistantProvider } from '@/features/ai-assistant/AssistantProvider'
import { CompetitionPage } from '@/features/competition/CompetitionPage'
import { LearningPage } from '@/features/learning/LearningPage'
import { LessonPage } from '@/features/learning/LessonPage'
import { Onboarding } from '@/features/onboarding/Onboarding'
import { PlaygroundPage } from '@/features/playground/PlaygroundPage'
import { ProblemPage } from '@/features/playground/ProblemPage'
import { ScratchPage } from '@/features/playground/ScratchPage'
import { ProfilePage } from '@/features/profile/ProfilePage'
import { useSession } from '@/features/session/session-context'
import { Shell } from './Shell'
import { ErrorScreen, LoadingScreen } from './StatusScreens'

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
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="/playground" replace />} />
      </Route>
    </Routes>
  )
}
