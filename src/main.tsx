import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { App } from '@/app/App'
import { SetupScreen } from '@/app/StatusScreens'
import { createTopicLoader } from '@/features/learning/topics'
import { createProfileService } from '@/features/session/profile-service'
import { SessionProvider } from '@/features/session/SessionProvider'
import { config, supabase } from '@/lib/supabase'
import './styles/index.css'

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')

// Created once, outside render, so effects that depend on them run only once.
const services = supabase && { profiles: createProfileService(supabase), loadTopics: createTopicLoader(supabase) }

createRoot(root).render(
  <StrictMode>
    {services ? (
      <BrowserRouter>
        <SessionProvider service={services.profiles}>
          <App loadTopics={services.loadTopics} />
        </SessionProvider>
      </BrowserRouter>
    ) : (
      <SetupScreen reason={config.ok ? 'Supabase could not start.' : config.reason} />
    )}
  </StrictMode>,
)
