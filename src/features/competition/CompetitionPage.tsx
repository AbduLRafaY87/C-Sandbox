import { ArrowUp, CalendarDays, Flame, TrendingUp } from 'lucide-react'
import { useCallback } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useServices } from '@/app/services'
import { buttonClass } from '@/components/Button'
import { CountUp } from '@/components/CountUp'
import { LoadStatus } from '@/components/LoadStatus'
import { PageTitle } from '@/components/PageTitle'
import { ProgressBar } from '@/components/Progress'
import { XP } from '@/features/playground/xp'
import { useLoad } from '@/lib/use-load'
import { AchievementGrid } from './AchievementCard'
import type { Period, RankRow, Standing } from './competition'
import { rankingName, useLastSeen } from './last-seen'
import { levelFor } from './levels'
import { Podium, RankTable } from './Ranking'

const PERIODS: { value: Period; label: string }[] = [
  { value: 'week', label: 'This week' },
  { value: 'all', label: 'All time' },
]
const AWARDS = [
  { label: 'Easy problem', xp: XP.easy },
  { label: 'Intermediate problem', xp: XP.intermediate },
  { label: 'Advanced problem', xp: XP.advanced },
  { label: 'Big challenge', xp: XP.challenge },
]

export function CompetitionPage() {
  const [params, setParams] = useSearchParams()
  const period: Period = params.get('period') === 'all' ? 'all' : 'week'

  return (
    <>
      <PageTitle>Leaderboard</PageTitle>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div>
          <h1 className="text-4xl font-extrabold">Leaderboard</h1>
          <p className="mt-2 text-muted">
            {period === 'week' ? 'A fresh start every Monday, Pakistan time.' : 'Every XP earned since the start.'}
          </p>
        </div>
        <div role="group" aria-label="Period" className="relative grid grid-cols-2 rounded-2xl bg-sunken p-1">
          <span
            aria-hidden="true"
            className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-xl bg-surface shadow-lift transition-transform duration-300 ease-out-soft ${
              period === 'all' ? 'translate-x-full' : ''
            }`}
          />
          {PERIODS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={period === value}
              onClick={() => setParams(value === 'week' ? {} : { period: value }, { replace: true })}
              className="relative min-h-10 rounded-xl px-5 font-semibold text-muted transition-colors hover:text-ink aria-pressed:text-brand"
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-8 grid items-start gap-6 lg:grid-rows-[auto_1fr] lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-8">
        <RankingSection key={period} period={period} />
        <LevelCard />
      </div>
      <Personal />
      <Rules />
    </>
  )
}

function RankingSection({ period }: { period: Period }) {
  const { competition } = useServices()
  const load = useCallback(() => competition.ranking(period), [competition, period])
  const [state, retry] = useLoad(load)
  if (state.status !== 'ready')
    return (
      <div className="min-h-96 lg:row-span-2">
        <LoadStatus
          label="Loading the ranking…"
          message={state.status === 'error' ? state.message : undefined}
          onRetry={retry}
        />
      </div>
    )
  const { rows, standing } = state.data
  // A podium needs three students. With fewer, a plain list says it better.
  const top = rows.length >= 3 ? rows.slice(0, 3) : []
  const rest = rows.slice(top.length)
  return (
    <>
      <div className="order-2 min-w-0 lg:order-none lg:row-span-2">
        {rows.length === 0 ? (
          <div className="card px-6 py-14 text-center">
            <p className="font-display text-2xl font-extrabold">
              {period === 'week' ? 'Nobody has earned XP this week yet.' : 'Nobody has earned XP yet.'}
            </p>
            <p className="mt-2 text-muted">Solve one problem and the first place is yours.</p>
          </div>
        ) : (
          <div className="card overflow-hidden">
            {top.length > 0 && (
              <div className={`px-3 pt-12 sm:px-8 ${rest.length > 0 ? 'border-b border-line' : ''}`}>
                <Podium rows={top} />
              </div>
            )}
            {rest.length > 0 && <RankTable rows={rest} before={top[2]?.place} />}
          </div>
        )}
      </div>
      <StandingCard standing={standing} period={period} me={rows.find((row) => row.isMe)} />
    </>
  )
}

function StandingCard({ standing, period, me }: { standing: Standing; period: Period; me: RankRow | undefined }) {
  const { xp, place, students, nextPlace, gap } = standing
  const before = useLastSeen(`place:${me?.avatarSeed ?? 'nobody'}:${rankingName(period)}`, place ?? 0)
  const climbed = before && place ? before - place : 0
  return (
    <section
      aria-labelledby="standing"
      className="order-1 rounded-card bg-linear-to-br from-brand to-brand-deep p-6 text-white lg:order-none"
    >
      <h2 id="standing" className="text-base font-semibold">
        {period === 'week' ? 'Your week' : 'Your total'}
      </h2>
      <p className="mt-1 font-display text-5xl font-extrabold">
        <CountUp to={xp} /> <span className="text-2xl">XP</span>
      </p>
      {place === null ? (
        <p className="mt-3">Solve a problem to join this ranking.</p>
      ) : (
        <>
          <p className="mt-3 font-semibold">
            Place {place} of {students}
          </p>
          <p>{gap === null ? "You're in first place. Nice work." : `${gap} XP to reach place ${nextPlace}`}</p>
          {/* Only good news: falling behind while taking a break is nothing to point at. */}
          {climbed > 0 && (
            <p className="mt-3 inline-flex animate-award items-center gap-1.5 rounded-full bg-white px-3 py-1 text-sm font-semibold text-success">
              <ArrowUp aria-hidden="true" className="size-4" />
              Up {climbed} {climbed === 1 ? 'place' : 'places'} since you last looked
            </p>
          )}
        </>
      )}
      <Link to="/playground" className={buttonClass('light', 'mt-5 w-full')}>
        Find a problem
      </Link>
    </section>
  )
}

function LevelCard() {
  const { progress } = useServices()
  const load = useCallback(() => progress.load(), [progress])
  const [state, retry] = useLoad(load)
  if (state.status !== 'ready')
    return (
      <div className="card order-3 min-h-40 p-6 lg:order-none">
        <LoadStatus
          label="Loading your level…"
          message={state.status === 'error' ? state.message : undefined}
          onRetry={retry}
        />
      </div>
    )
  const { xp } = state.data
  const level = levelFor(xp)
  return (
    <section aria-labelledby="level" className="card order-3 p-6 lg:order-none">
      <div className="flex items-center gap-4">
        <span
          aria-hidden="true"
          className="grid size-14 shrink-0 rotate-45 place-items-center rounded-2xl bg-linear-to-br from-gold to-gold-deep text-white"
        >
          <span className="-rotate-45 font-display text-2xl font-extrabold">{level.number}</span>
        </span>
        <div className="pl-2">
          <p className="text-sm text-muted">Level {level.number}</p>
          <h2 id="level" className="text-xl font-extrabold">
            {level.name}
          </h2>
        </div>
      </div>
      {level.next ? (
        <>
          <ProgressBar
            value={xp - level.from}
            max={level.next.from - level.from}
            label={`Progress to level ${level.number + 1}`}
            tone="gold"
            className="mt-6 h-2.5!"
          />
          <p className="mt-2.5 text-sm">
            <span className="font-semibold">{level.next.from - xp} XP</span>{' '}
            <span className="text-muted">until {level.next.name}</span>
          </p>
        </>
      ) : (
        <p className="mt-5 text-sm text-muted">The highest level there is.</p>
      )}
    </section>
  )
}

function Personal() {
  const { competition } = useServices()
  const load = useCallback(() => Promise.all([competition.achievements(), competition.records()]), [competition])
  const [state, retry] = useLoad(load)
  return (
    <section aria-labelledby="badges" className="mt-16">
      {state.status !== 'ready' ? (
        <>
          <h2 id="badges" className="mb-4 text-2xl font-extrabold">
            Your badges
          </h2>
          <LoadStatus
            label="Loading your badges…"
            message={state.status === 'error' ? state.message : undefined}
            onRetry={retry}
          />
        </>
      ) : (
        <>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
            <div>
              <h2 id="badges" className="text-2xl font-extrabold">
                Your badges
              </h2>
              <p className="mt-1 text-muted">
                {state.data[0].filter((badge) => badge.earnedAt).length} of {state.data[0].length} earned
              </p>
            </div>
            <dl className="flex flex-wrap gap-x-8 gap-y-3">
              {[
                { label: 'Days practised', value: state.data[1].practiceDays, icon: CalendarDays },
                { label: 'Longest run of days', value: state.data[1].longestRun, icon: Flame },
                { label: 'Best week', value: `${state.data[1].bestWeekXp} XP`, icon: TrendingUp },
              ].map(({ label, value, icon: Icon }) => (
                <div key={label} className="flex flex-col-reverse">
                  <dt className="flex items-center gap-1.5 text-sm text-muted">
                    <Icon aria-hidden="true" className="size-4 text-brand" /> {label}
                  </dt>
                  <dd className="font-display text-2xl font-extrabold">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <AchievementGrid achievements={state.data[0]} />
        </>
      )}
    </section>
  )
}

function Rules() {
  return (
    <section
      aria-labelledby="rules"
      className="mt-16 grid gap-x-14 gap-y-7 rounded-panel bg-sunken p-6 sm:p-9 md:grid-cols-2"
    >
      <div>
        <h2 id="rules" className="text-2xl font-extrabold">
          How XP works
        </h2>
        <dl className="mt-4 divide-y divide-line-strong/30">
          {AWARDS.map(({ label, xp }) => (
            <div key={label} className="flex justify-between gap-4 py-2.5">
              <dt>{label}</dt>
              <dd className="font-mono font-semibold text-gold-deep">{xp} XP</dd>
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
