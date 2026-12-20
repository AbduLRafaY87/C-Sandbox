import { Fragment, type ReactNode } from 'react'

/** Renders the small text format used by our own content: paragraphs, lists, code blocks, `code` and **bold**. */
export function Prose({ text, className = '' }: { text: string; className?: string }) {
  const parts = text.trim().split(/^```\n([\s\S]*?)^```$/m)
  return (
    <div className={`max-w-prose space-y-3 ${className}`}>
      {parts.map((part, i) =>
        i % 2 ? (
          <pre key={i} className="overflow-x-auto rounded-lg bg-editor px-4 py-3 font-mono text-sm text-editor-text">
            {part.trimEnd()}
          </pre>
        ) : (
          part
            .split(/\n{2,}/)
            .filter((block) => block.trim())
            .map((block, j) => <Block key={`${i}-${j}`} text={block.trim()} />)
        ),
      )}
    </div>
  )
}

function Block({ text }: { text: string }) {
  const lines = text.split('\n')
  if (lines.every((line) => /^\d+\. /.test(line)))
    return (
      <ol className="list-decimal space-y-1 pl-6">
        {lines.map((line) => (
          <li key={line}>
            <Inline text={line.replace(/^\d+\. /, '')} />
          </li>
        ))}
      </ol>
    )
  return (
    <p>
      <Inline text={text} />
    </p>
  )
}

export function Inline({ text }: { text: string }): ReactNode {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((part, i) => {
    if (part.startsWith('`'))
      return (
        <code key={i} className="rounded bg-ink/7 px-1 py-0.5 font-mono text-[0.9em]">
          {part.slice(1, -1)}
        </code>
      )
    if (part.startsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>
    return <Fragment key={i}>{part}</Fragment>
  })
}
