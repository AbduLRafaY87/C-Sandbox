import { Check, Copy } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Token } from './highlight'

interface Props {
  code: string
  /** Program output and plans are shown without colours. */
  plain?: boolean
  copy?: boolean
}

export function CodeBlock({ code, plain = false, copy = false }: Props) {
  const text = code.trimEnd()
  const [coloured, setColoured] = useState<{ text: string; tokens: Token[] } | null>(null)

  useEffect(() => {
    if (plain) return
    let active = true
    // Loaded on demand. Until then, or if it fails, the same text is shown without colours.
    import('./highlight').then(
      ({ highlight }) => active && setColoured({ text, tokens: highlight(text) }),
      () => undefined,
    )
    return () => {
      active = false
    }
  }, [text, plain])

  return (
    <div className="group/code relative">
      <pre
        // Focusable so that keyboard users can scroll it.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        className={`overflow-x-auto rounded-control bg-editor [scrollbar-color:var(--color-night-line)_transparent] [scrollbar-width:thin] px-4 py-3.5 font-mono text-sm leading-relaxed text-editor-text ${copy ? 'pr-24' : ''}`}
      >
        {coloured?.text === text
          ? coloured.tokens.map((token, i) =>
              token.className ? (
                <span key={i} className={token.className}>
                  {token.text}
                </span>
              ) : (
                token.text
              ),
            )
          : text}
      </pre>
      {copy && <CopyButton text={text} />}
    </div>
  )
}

function CopyButton({ text }: { text: string }) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle')
  useEffect(() => {
    if (state === 'idle') return
    const timer = setTimeout(() => setState('idle'), 2000)
    return () => clearTimeout(timer)
  }, [state])
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard.writeText(text).then(
          () => setState('done'),
          () => setState('failed'),
        )
      }}
      className="absolute top-2 right-2 inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-night-raised px-2.5 text-xs font-semibold text-editor-text transition hover:bg-night-line"
    >
      {state === 'done' ? <Check aria-hidden="true" className="size-3.5" /> : <Copy aria-hidden="true" className="size-3.5" />}
      <span aria-live="polite">{state === 'done' ? 'Copied' : state === 'failed' ? "Can't copy" : 'Copy'}</span>
    </button>
  )
}
