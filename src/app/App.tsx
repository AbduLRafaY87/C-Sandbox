import { Navigate, Route, Routes } from 'react-router'
import { CompetitionPage } from '@/features/competition/CompetitionPage'
import { LearningPage } from '@/features/learning/LearningPage'
import type { LoadTopics } from '@/features/learning/topics'
import { Onboarding } from '@/features/onboarding/Onboarding'
import { PlaygroundPage } from '@/features/playground/PlaygroundPage'
import { ProfilePage } from '@/features/profile/ProfilePage'
import { useSession } from '@/features/session/session-context'
import { Shell } from './Shell'
import { ErrorScreen, LoadingScreen } from './StatusScreens'

export function App({ loadTopics }: { loadTopics: LoadTopics }) {
  const { state, retry } = useSession()
  if (state.status === 'loading') return <LoadingScreen />
  if (state.status === 'error') return <ErrorScreen message={state.message} onRetry={retry} />
  if (state.status === 'new') return <Onboarding />

  return (
    <Routes>
      <Route element={<Shell />}>
        <Route path="/playground" element={<PlaygroundPage />} />
        <Route path="/competition" element={<CompetitionPage />} />
        <Route path="/learning" element={<LearningPage loadTopics={loadTopics} />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="/playground" replace />} />
      </Route>
    </Routes>
  )
}
