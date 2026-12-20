import { Link } from 'react-router'
import { useProfile } from '@/features/session/session-context'

export function PlaygroundPage() {
  const { displayName } = useProfile()
  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight break-words">You're in, {displayName}</h1>
      <p className="mt-3 max-w-prose text-muted">
        The C editor and practice problems are still being built, so there is nothing to solve here yet. Your name is
        saved for next time.
      </p>
      <div className="mt-10 max-w-2xl rounded-xl bg-editor p-6 text-editor-text sm:p-8">
        <h2 className="text-2xl font-bold text-white">Start with the course map</h2>
        <p className="mt-2">See every topic from your lab manuals, with the pages to read before practice opens.</p>
        <Link
          to="/learning"
          className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-white px-5 font-semibold text-brand-deep hover:bg-brand-tint focus-visible:outline-white"
        >
          View the topics
        </Link>
      </div>
    </>
  )
}
