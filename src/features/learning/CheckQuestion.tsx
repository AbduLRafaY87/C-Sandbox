import { CircleAlert, CircleCheck } from 'lucide-react'
import { useId, useState } from 'react'
import { Inline } from '@/components/Prose'
import type { Check } from './learning'

// Short code such as "a[7]" or "malloc(20)" is easier to read in the code font.
const looksLikeCode = (text: string) => !text.includes('`') && /[[\]&;%=<>]|\w\(/.test(text)

export function CheckQuestion({ check, number }: { check: Check; number: number }) {
  const name = useId()
  const [choice, setChoice] = useState<number | null>(null)
  const right = choice === check.answer
  return (
    <fieldset className="card p-5 sm:p-6">
      <legend className="float-left mb-4 w-full font-semibold">
        <span aria-hidden="true" className="mr-2 font-display font-extrabold text-brand">
          {number}
        </span>
        <Inline text={check.question} />
      </legend>
      <div className="clear-both grid gap-2 sm:grid-cols-2">
        {check.options.map((option, i) => {
          const look =
            choice !== i
              ? 'border-line hover:border-brand hover:bg-paper'
              : right
                ? 'border-success bg-success-tint'
                : 'border-danger bg-danger-tint'
          return (
            <label
              key={option}
              className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-control border px-4 py-2 transition-colors duration-200 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-info ${look}`}
            >
              <input
                type="radio"
                name={name}
                checked={choice === i}
                onChange={() => setChoice(i)}
                className="size-4 shrink-0 accent-brand outline-none"
              />
              <span className={`min-w-0 break-words ${looksLikeCode(option) ? 'font-mono text-[0.95em]' : ''}`}>
                <Inline text={option} />
              </span>
            </label>
          )
        })}
      </div>
      <div role="status">
        {choice !== null &&
          (right ? (
            <p className="mt-4 flex animate-rise gap-2.5">
              <CircleCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 animate-award text-success" />
              <span>
                <strong className="text-success">Right.</strong> <Inline text={check.explanation} />
              </span>
            </p>
          ) : (
            <p className="mt-4 flex animate-rise gap-2.5">
              <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-danger" />
              <span>Not this one. Look at the question again and try another answer.</span>
            </p>
          ))}
      </div>
    </fieldset>
  )
}
