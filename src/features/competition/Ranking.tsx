import { Crown } from 'lucide-react'
import { Avatar } from '@/components/Avatar'
import type { RankRow } from './competition'

const solvedText = (row: RankRow) =>
  `${row.problems} solved${row.challenges > 0 ? `, ${row.challenges} big` : ''}`

const STEP = [
  { order: 'order-2', height: 'h-32 sm:h-40', look: 'bg-linear-to-b from-brand to-brand-deep text-white' },
  { order: 'order-1', height: 'h-24 sm:h-28', look: 'bg-night text-white' },
  { order: 'order-3', height: 'h-20 sm:h-22', look: 'bg-line text-ink' },
]

/** The first three rows. The place on each step is the real one, so students with equal XP share a number. */
export function Podium({ rows }: { rows: RankRow[] }) {
  return (
    <ol aria-label="Top three" className="grid grid-cols-3 items-end gap-2 sm:gap-4">
      {rows.map((row, i) => {
        const step = STEP[i]
        if (!step) return null
        return (
          <li key={row.avatarSeed} className={`min-w-0 text-center ${step.order}`}>
            <div className="animate-rise" style={{ animationDelay: `${300 - i * 100}ms` }}>
              <div className="relative mx-auto w-fit">
                {row.place === 1 && (
                  <Crown
                    aria-hidden="true"
                    className="absolute -top-7 left-1/2 size-6 -translate-x-1/2 fill-gold text-gold-deep"
                  />
                )}
                <span className={`block rounded-full p-1 ${row.place === 1 ? 'bg-gold' : 'bg-line'}`}>
                  <Avatar seed={row.avatarSeed} name={row.name} size={row.place === 1 ? 64 : 52} />
                </span>
              </div>
              <p className="mt-2 truncate font-display font-bold">
                <bdi>{row.name}</bdi>
              </p>
              <p className="text-sm text-muted">
                {row.isMe && <span className="font-semibold text-brand">You, </span>}
                {solvedText(row)}
              </p>
            </div>
            <div
              className={`mt-3 flex origin-bottom animate-grow-y flex-col items-center justify-center rounded-t-card ${step.height} ${step.look}`}
              style={{ animationDelay: `${200 - i * 80}ms` }}
            >
              <p className="font-display text-3xl font-extrabold sm:text-4xl">
                <span className="sr-only">Place </span>
                {row.place}
              </p>
              <p className="font-mono text-sm font-semibold">{row.xp} XP</p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

/** `before` is the place just above this table, so a jump to the student's own row further down can be marked. */
export function RankTable({ rows, before = 0 }: { rows: RankRow[]; before?: number }) {
  return (
    <table className="w-full border-collapse text-left">
      <caption className="sr-only">Students ranked by XP</caption>
      <thead>
        <tr className="border-b border-line text-sm text-muted">
          <th scope="col" className="py-3 pr-4 pl-4 font-medium sm:pl-5">
            Place
          </th>
          <th scope="col" className="w-full py-3 font-medium">
            Student
          </th>
          <th scope="col" className="hidden px-4 py-3 text-right font-medium sm:table-cell">
            Problems
          </th>
          <th scope="col" className="hidden px-4 py-3 text-right font-medium sm:table-cell">
            Challenges
          </th>
          <th scope="col" className="py-3 pr-4 pl-4 text-right font-medium sm:pr-5">
            XP
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => {
          const above = rows[i - 1]?.place ?? before
          const skipped = row.isMe && above > 0 && row.place > above + 1
          return (
            <LeaderboardRow key={row.avatarSeed} row={row} separated={skipped} />
          )
        })}
      </tbody>
    </table>
  )
}

function LeaderboardRow({ row, separated }: { row: RankRow; separated: boolean }) {
  return (
    <tr
      className={`border-b border-line transition-colors last:border-b-0 ${
        row.isMe ? 'bg-brand-tint shadow-[inset_4px_0_0_var(--color-brand)]' : 'hover:bg-paper'
      } ${separated ? 'border-t-4 border-t-line' : ''}`}
    >
      <td className="py-3 pr-4 pl-4 font-display text-lg font-bold sm:pl-5">{row.place}</td>
      <th scope="row" className="max-w-0 py-3 font-normal">
        <span className="flex items-center gap-3">
          <Avatar seed={row.avatarSeed} name={row.name} />
          <span className="min-w-0">
            <span className="block truncate font-semibold">
              <bdi>{row.name}</bdi> {row.isMe && <span className="font-medium text-brand">(you)</span>}
            </span>
            <span className="block truncate text-sm text-muted sm:hidden">{solvedText(row)}</span>
          </span>
        </span>
      </th>
      <td className="hidden px-4 py-3 text-right sm:table-cell">{row.problems}</td>
      <td className="hidden px-4 py-3 text-right sm:table-cell">{row.challenges}</td>
      <td className="py-3 pr-4 text-right font-mono font-semibold sm:pr-5">{row.xp}</td>
    </tr>
  )
}
