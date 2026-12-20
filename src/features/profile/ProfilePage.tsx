import { useState } from 'react'
import { Avatar } from '@/components/Avatar'
import { NameForm } from '@/components/NameForm'
import { Notice } from '@/components/Notice'
import { PageTitle } from '@/components/PageTitle'
import { AccountSection } from '@/features/account/AccountSection'
import { AiSettings } from '@/features/ai-assistant/AiSettings'
import { useProfile, useSession } from '@/features/session/session-context'

export function ProfilePage() {
  const profile = useProfile()
  const { rename } = useSession()
  const [saved, setSaved] = useState(false)
  const joined = new Date(profile.createdAt).toLocaleDateString(undefined, { dateStyle: 'long' })

  return (
    <div className="max-w-xl">
      <PageTitle>Your profile</PageTitle>
      <div className="flex items-center gap-4">
        <Avatar seed={profile.avatarSeed} name={profile.displayName} size={64} />
        <div className="min-w-0">
          <h1 className="truncate text-3xl font-bold tracking-tight">{profile.displayName}</h1>
          <p className="text-muted">Joined {joined}</p>
        </div>
      </div>
      <div className="mt-10">
        <NameForm
          label="Your name"
          submitLabel="Save name"
          initialValue={profile.displayName}
          onChange={() => setSaved(false)}
          onSubmit={async (name) => {
            await rename(name)
            setSaved(true)
          }}
        />
        <p role="status" className="min-h-6 font-medium text-success">
          {saved && 'Name saved.'}
        </p>
      </div>
      {profile.nameHidden && (
        <div className="mt-6">
          <Notice title="Your name is hidden on the leaderboard">
            <p className="text-muted">
              The site owner hid it, so others see "Hidden name". Your XP and place are not affected. Choose a suitable name,
              then ask the owner to show it again.
            </p>
          </Notice>
        </div>
      )}
      <div className="mt-8">
        <AccountSection />
      </div>
      <AiSettings />
    </div>
  )
}
