import { useCallback } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useServices } from '@/app/services'
import { Avatar } from '@/components/Avatar'
import { LoadStatus } from '@/components/LoadStatus'
import { PageTitle } from '@/components/PageTitle'
import { useLoad } from '@/lib/use-load'
import { BadgeGrid } from './badges'
import type { Period, RankRow, Standing } from './competition'

const PERIODS: { value: Period; label: string }[] = [
  { value: 'week', label: 'This week' },
  { value: 'all', label: 'All time' },
]
const AWARDS = [
  { label: 'Easy problem', xp: '50 XP' },
  { label: 'Intermediate problem', xp: '100 XP' },
  { label: 'Advanced problem', xp: '150 XP' },
  { label: 'Big challenge', xp: '300 XP' },
]

export function CompetitionPage() {
  const [params, setParams] = useSearchParams()
  const period: Period = params.get('period') === 'all' ? 'all' : 'week'

  return (
    <>
      <PageTitle>Leaderboard</PageTitle>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div>
          <h1 className="text-4xl font-bold tracking-tight">Leaderboard</h1>
          <p className="mt-2 text-muted">
            {period === 'week' ? 'A fresh start every Monday, Pakistan time.' : 'Every XP earned since the start.'}
          </p>
        </div>
        <div role="group" aria-label="Period" className="flex rounded-lg border border-line-strong bg-surface p-1">
          {PERIODS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={period === value}
              onClick={() => setParams(value === 'week' ? {} : { period: value }, { replace: true })}
              className="min-h-10 rounded-md px-4 font-semibold hover:text-brand aria-pressed:bg-brand aria-pressed:text-white"
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <Ranking period={period} />
      <Personal />
      <Rules />
    </>
  )
}

function Ranking({ period }: { period: Period }) {
  const { competition } = useServices()
  const load = useCallback(() => competition.ranking(period), [competition, period])
  const [state, retry] = useLoad(load)
  if (state.status !== 'ready')
    return (
      <div className="mt-8 min-h-64">
        <LoadStatus
          label="Loading the ranking…"
          message={state.status === 'error' ? state.message : undefined}
          onRetry={retry}
        />
      </div>
    )
  const { rows, standing } = state.data
  return (
    <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="order-2 lg:order-1">
        {rows.length === 0 ? (
          <div className="border-y border-line-strong py-10">
            <p className="text-lg font-semibold">
              {period === 'week' ? 'Nobody has earned XP this week yet.' : 'Nobody has earned XP yet.'}
            </p>
            <p className="mt-1 text-muted">Solve one problem and the first place is yours.</p>
          </div>
        ) : (
          <RankTable rows={rows} />
        )}
      </div>
      <StandingCard standing={standing} period={period} />
    </div>
  )
}

function RankTable({ rows }: { rows: RankRow[] }) {
  return (
    <table className="w-full border-collapse text-left">
      <caption className="sr-only">Students ranked by XP</caption>
      <thead>
        <tr className="border-b border-line-strong text-sm text-muted">
          <th scope="col" className="py-2 pr-5 pl-3 font-semibold">
            Place
          </th>
          <th scope="col" className="w-full py-2 font-semibold">
            Student
          </th>
          <th scope="col" className="hidden px-4 py-2 text-right font-semibold sm:table-cell">
            Problems
          </th>
          <th scope="col" className="hidden px-4 py-2 text-right font-semibold sm:table-cell">
            Challenges
          </th>
          <th scope="col" className="py-2 pr-3 pl-4 text-right font-semibold">
            XP
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => {
          // The last row can be the student's own place, far below the rest of the list.
          const skipped = i > 0 && row.isMe && row.place > i + 1 && row.place > (rows[i - 1]?.place ?? 0) + 1
          return (
            <tr
              key={row.avatarSeed}
              className={`border-b border-line ${row.isMe ? 'bg-brand-tint' : ''} ${skipped ? 'border-t-4 border-t-line' : ''}`}
            >
              <td className="py-3 pr-5 pl-3 font-display text-lg font-bold">{row.place}</td>
              <th scope="row" className="max-w-0 py-3 font-normal">
                <span className="flex items-center gap-3">
                  <Avatar seed={row.avatarSeed} name={row.name} />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">
                      <bdi>{row.name}</bdi> {row.isMe && <span className="font-normal text-brand-deep">(you)</span>}
                    </span>
                    <span className="block truncate text-sm text-muted sm:hidden">
                      {row.problems} solved
                      {row.challenges > 0 && `, ${row.challenges} big`}
                    </span>
                  </span>
                </span>
              </th>
              <td className="hidden px-4 py-3 text-right sm:table-cell">{row.problems}</td>
              <td className="hidden px-4 py-3 text-right sm:table-cell">{row.challenges}</td>
              <td className="py-3 pr-3 text-right font-mono font-semibold">{row.xp}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

function StandingCard({ standing, period }: { standing: Standing; period: Period }) {
  const { xp, place, students, nextPlace, gap } = standing
  return (
    <section aria-labelledby="standing" className="order-1 rounded-xl bg-brand p-5 text-white lg:order-2">
      <h2 id="standing" className="font-semibold">
        {period === 'week' ? 'Your week' : 'Your total'}
      </h2>
      <p className="mt-2 font-display text-4xl font-bold">{xp} XP</p>
      {place === null ? (
        <p className="mt-2">Solve a problem to join this ranking.</p>
      ) : (
        <>
          <p className="mt-2">
            Place {place} of {students}
          </p>
          <p>{gap === null ? "You're in first place. Nice work." : `${gap} XP to reach place ${nextPlace}`}</p>
        </>
      )}
      <Link
        to="/playground"
        className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-white px-4 font-semibold text-brand-deep hover:bg-brand-tint focus-visible:outline-white"
      >
        Find a problem
      </Link>
    </section>
  )
}

function Personal() {
  const { competition } = useServices()
  const load = useCallback(() => Promise.all([competition.achievements(), competition.records()]), [competition])
  const [state, retry] = useLoad(load)
  return (
    <section aria-labelledby="badges" className="mt-14">
      <h2 id="badges" className="text-2xl font-bold">
        Your badges
      </h2>
      {state.status !== 'ready' ? (
        <div className="mt-4">
          <LoadStatus
            label="Loading your badges…"
            message={state.status === 'error' ? state.message : undefined}
            onRetry={retry}
          />
        </div>
      ) : (
        <>
          <dl className="mt-3 mb-7 flex flex-wrap gap-x-8 gap-y-1">
            {[
              { label: 'Days practised', value: state.data[1].practiceDays },
              { label: 'Longest run of days', value: state.data[1].longestRun },
              { label: 'Best week', value: `${state.data[1].bestWeekXp} XP` },
            ].map(({ label, value }) => (
              <div key={label} className="flex gap-2">
                <dt className="text-muted">{label}</dt>
                <dd className="font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          <BadgeGrid achievements={state.data[0]} />
        </>
      )}
    </section>
  )
}

function Rules() {
  return (
    <section aria-labelledby="rules" className="mt-14 grid gap-x-12 gap-y-6 md:grid-cols-2">
      <div>
        <h2 id="rules" className="text-2xl font-bold">
          How XP works
        </h2>
        <dl className="mt-4 divide-y divide-line border-y border-line-strong">
          {AWARDS.map(({ label, xp }) => (
            <div key={label} className="flex justify-between gap-4 py-2.5">
              <dt>{label}</dt>
              <dd className="font-mono font-semibold">{xp}</dd>
            </div>
          ))}
        </dl>
      </div>
      <ul className="list-disc space-y-2.5 self-end pl-5 marker:text-brand">
        <li>You earn XP once for each problem, the first time it is accepted.</li>
        <li>Wrong attempts cost nothing, and speed earns nothing extra.</li>
        <li>Students with the same XP share a place.</li>
        <li>Others see your name, avatar, XP and number of solved problems, and nothing else.</li>
        <li>Guest accounts are easy to create, so treat this ranking as friendly, not official.</li>
      </ul>
    </section>
  )
}
