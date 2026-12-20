import { useState } from 'react'
import { Button } from '@/components/Button'
import { Notice } from '@/components/Notice'
import { describeError } from '@/features/session/profile-service'
import { useProfile, useSession, type EmailActions } from '@/features/session/session-context'
import { EmailCodeForm } from './EmailCodeForm'

/** How this account can be recovered: link an email as a guest, or sign out when that is safe. */
export function AccountSection() {
  const profile = useProfile()
  const { email } = useSession()

  if (!profile.isGuest) return <LinkedAccount address={profile.email} email={email} />
  if (!email)
    return (
      <Notice title="You're using a guest account">
        <p className="text-muted">
          It lives in this browser. If you clear site data or move to another device, it can't be recovered. This site
          doesn't offer sign-in by email yet.
        </p>
      </Notice>
    )
  return (
    <section aria-labelledby="keep">
      <h2 id="keep" className="text-2xl font-bold">
        Keep your progress
      </h2>
      <p className="mt-2 mb-5 text-muted">
        You're using a guest account that lives only in this browser. Link an email, and you can sign in again on any
        device. Other students never see it.
      </p>
      <EmailCodeForm
        onRequest={email.requestLink}
        onConfirm={email.confirmLink}
        confirmLabel="Link this email"
        sentNote="We've sent you a code. It can take a minute, and it may be in your spam folder."
      />
    </section>
  )
}

function LinkedAccount({ address, email }: { address: string | null; email: EmailActions | null }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function leave() {
    setBusy(true)
    try {
      await email?.signOut()
    } catch (cause) {
      setError(describeError(cause))
      setBusy(false)
    }
  }
  return (
    <section aria-labelledby="account">
      <h2 id="account" className="text-2xl font-bold">
        Your account
      </h2>
      <p className="mt-2">
        Linked to <strong className="break-all">{address}</strong>. Use it to sign in on another device.
      </p>
      {email && (
        <Button variant="quiet" onClick={() => void leave()} disabled={busy} className="mt-4">
          {busy ? 'Signing out…' : 'Sign out on this device'}
        </Button>
      )}
      <p role="alert" className="mt-2 font-medium text-danger">
        {error}
      </p>
    </section>
  )
}
