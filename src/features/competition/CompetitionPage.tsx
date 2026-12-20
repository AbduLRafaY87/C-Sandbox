const AWARDS = [
  { label: 'Easy problem', xp: '50 XP' },
  { label: 'Intermediate problem', xp: '100 XP' },
  { label: 'Advanced problem', xp: '150 XP' },
  { label: 'Big challenge', xp: '300 XP' },
]

export function CompetitionPage() {
  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight">How the competition will work</h1>
      <p className="mt-3 max-w-prose text-muted">
        The leaderboard isn't open yet. The XP you earn in the Playground is already being saved, and it will count from
        the first day.
      </p>
      <div className="mt-10 grid gap-10 md:grid-cols-2">
        <section aria-labelledby="xp">
          <h2 id="xp" className="text-2xl font-bold">
            What earns XP
          </h2>
          <dl className="mt-4 divide-y divide-line border-y border-line-strong">
            {AWARDS.map(({ label, xp }) => (
              <div key={label} className="flex justify-between gap-4 py-3">
                <dt>{label}</dt>
                <dd className="font-mono font-semibold">{xp}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section aria-labelledby="fair">
          <h2 id="fair" className="text-2xl font-bold">
            How it stays fair
          </h2>
          <ul className="mt-4 list-disc space-y-3 pl-5 marker:text-brand">
            <li>You earn XP the first time a problem is accepted. Solving it again adds nothing.</li>
            <li>Wrong attempts cost nothing. Debugging is part of learning.</li>
            <li>There is no bonus for speed, and no penalty for taking a break.</li>
            <li>Other students will see your chosen name and results, and nothing else.</li>
          </ul>
        </section>
      </div>
    </>
  )
}
