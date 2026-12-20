import { useState } from 'react'
import { NameForm } from '@/components/NameForm'
import { EmailCodeForm } from '@/features/account/EmailCodeForm'
import { useSession, type EmailActions } from '@/features/session/session-context'
import { NamePreview } from './NamePreview'

export function Onboarding() {
  const { start, email } = useSession()
  const [returning, setReturning] = useState(false)
  const [typed, setTyped] = useState('')

  return (
    <main className="grid min-h-dvh grid-rows-[auto_1fr] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-1">
      <section className="flex flex-col bg-logo-field p-5 sm:p-8 lg:justify-between lg:p-12">
        {/* The supplied logo, cropped (not scaled out of proportion) to its wordmark: the file has wide
            padding and a stray line on its edge. The panel matches the logo's own maroon. */}
        <div className="aspect-[324/115] w-44 overflow-hidden lg:w-64">
          <img
            src="/brand/Uni-Logo.png"
            alt="GU Tech, Ghazali University School of Technology"
            className="-mt-[41.7%] -ml-[27.8%] w-[155.2%] max-w-none"
          />
        </div>
        <div aria-hidden="true" className="hidden lg:block">
          <NamePreview name={typed} />
        </div>
        <p className="hidden max-w-sm text-white lg:block">Every C programmer starts with a greeting. Here's yours.</p>
      </section>
      <section className="flex flex-col justify-center px-5 py-10 sm:px-10 lg:px-16">
        <div className="w-full max-w-xl">
          <h1 className="text-lg font-semibold text-brand">Welcome to C-Sandbox</h1>
          {returning && email ? (
            <SignIn email={email} onBack={() => setReturning(false)} />
          ) : (
            <>
          <NameForm
            label="What should I call you?"
            labelClassName="mt-3 font-display text-4xl leading-tight font-bold tracking-tight sm:text-5xl"
            submitLabel="Let's start"
            onChange={setTyped}
            onSubmit={start}
          />
          <p className="mt-6 max-w-prose border-t border-line pt-5 text-muted">
            No email or password needed. Your progress is tied to this browser
            {email ? ', unless you link an email later in your profile.' : ', so clearing site data or switching devices means starting again.'}
          </p>
          {email && (
            <button
              type="button"
              onClick={() => setReturning(true)}
              className="mt-3 min-h-11 font-semibold text-brand underline underline-offset-4"
            >
              I already linked an email
            </button>
          )}
            </>
          )}
        </div>
      </section>
    </main>
  )
}

function SignIn({ email, onBack }: { email: EmailActions; onBack: () => void }) {
  return (
    <div className="mt-3">
      <h2 className="mb-5 text-4xl font-bold tracking-tight">Welcome back</h2>
      <EmailCodeForm
        onRequest={email.requestSignIn}
        onConfirm={email.confirmSignIn}
        confirmLabel="Sign in"
        sentNote="If this address is linked to an account, a code is on its way. Check your spam folder too."
      />
      <button type="button" onClick={onBack} className="min-h-11 font-semibold text-brand underline underline-offset-4">
        Start as someone new
      </button>
    </div>
  )
}
