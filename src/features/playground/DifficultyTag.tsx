import { DIFFICULTY_LABEL, type Difficulty } from './problems'

const STEPS: Record<Difficulty, number> = { easy: 1, intermediate: 2, advanced: 3 }

/** The word carries the meaning; the rising bars make it quick to scan. */
export function DifficultyTag({ difficulty }: { difficulty: Difficulty }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium">
      <span aria-hidden="true" className="flex items-end gap-0.5">
        {[1, 2, 3].map((step) => (
          <span
            key={step}
            className={`w-1 rounded-full ${step <= STEPS[difficulty] ? 'bg-brand' : 'bg-ink/15'}`}
            style={{ height: 3 + step * 3 }}
          />
        ))}
      </span>
      {DIFFICULTY_LABEL[difficulty]}
    </span>
  )
}
