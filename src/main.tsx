import { Analytics } from '@vercel/analytics/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { App } from '@/app/App'
import { ErrorBoundary } from '@/app/ErrorBoundary'
import { SetupScreen } from '@/app/StatusScreens'
import { ServicesContext } from '@/app/services'
import { createAiStore } from '@/features/ai-assistant/ai'
import { createCompetitionStore } from '@/features/competition/competition'
import { createLearningStore } from '@/features/learning/learning'
import { createJudge } from '@/features/playground/judge'
import { createProgressStore } from '@/features/playground/progress'
import { createProblemStore } from '@/features/playground/problems'
import { createProfileService } from '@/features/session/profile-service'
import { SessionProvider } from '@/features/session/SessionProvider'
import { withoutDetails } from '@/lib/analytics'
import { config, supabase } from '@/lib/supabase'
import './styles/index.css'

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')

// Created once, outside render, so effects that depend on them run only once.
const profiles = supabase && createProfileService(supabase)
const services = supabase && {
  learning: createLearningStore(supabase),
  problems: createProblemStore(supabase),
  progress: createProgressStore(supabase),
  judge: createJudge(supabase),
  competition: createCompetitionStore(supabase),
  ai: createAiStore(supabase),
}

createRoot(root).render(
  <StrictMode>
    <ErrorBoundary>
    {profiles && services ? (
      <BrowserRouter>
        <SessionProvider service={profiles} emailEnabled={import.meta.env.VITE_EMAIL_RECOVERY === 'on'}>
          <ServicesContext value={services}>
            <App />
          </ServicesContext>
        </SessionProvider>
      </BrowserRouter>
    ) : (
      <SetupScreen reason={config.ok ? 'Supabase could not start.' : config.reason} />
    )}
    </ErrorBoundary>
    {/* Development would load a script from another site, which the security policy rightly blocks. */}
    {import.meta.env.PROD && <Analytics beforeSend={withoutDetails} />}
  </StrictMode>,
)
