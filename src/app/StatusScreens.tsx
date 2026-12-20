import { Button } from '@/components/Button'
import { Notice } from '@/components/Notice'

const frame = 'mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-5 px-5'

export function LoadingScreen() {
  return (
    <main className={frame}>
      <p role="status" className="font-mono text-muted">
        Loading your workspace…
      </p>
    </main>
  )
}

export function ErrorScreen({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <main className={frame}>
      <h1 className="text-3xl font-bold">We couldn't open your workspace</h1>
      <Notice tone="error" title={message} />
      <Button onClick={onRetry} className="self-start">
        Try again
      </Button>
    </main>
  )
}

export function SetupScreen({ reason }: { reason: string }) {
  return (
    <main className={frame}>
      <h1 className="text-3xl font-bold">C-Sandbox needs its database settings</h1>
      <Notice tone="error" title={reason} />
      <p>
        Copy <code className="font-mono text-brand">.env.example</code> to{' '}
        <code className="font-mono text-brand">.env.local</code>, add your Supabase URL and publishable key, then
        restart the app. The README has the full steps.
      </p>
    </main>
  )
}
