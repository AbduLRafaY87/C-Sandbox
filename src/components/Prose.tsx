import { Fragment, type ReactNode } from 'react'

type Block =
  | { kind: 'code'; text: string }
  | { kind: 'heading'; text: string }
  | { kind: 'p'; text: string }
  | { kind: 'ul' | 'ol'; items: string[] }

/**
 * Splits a small text format into blocks: # headings, "- ", "* " and "1. " lists, ``` code, and paragraphs.
 * It is used for our own content and for AI answers. The result is rendered as text, so HTML in it does nothing.
 */
export function parseProse(text: string): Block[] {
  const blocks: Block[] = []
  let paragraph: string[] = []
  const endParagraph = () => {
    if (paragraph.length) blocks.push({ kind: 'p', text: paragraph.join(' ') })
    paragraph = []
  }
  const lines = text.trim().split('\n')
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? ''
    const item = /^(?:([-*])|\d+\.) +(.*)$/.exec(line)
    if (line.startsWith('```')) {
      endParagraph()
      const end = lines.findIndex((l, j) => j > i && l.startsWith('```'))
      const stop = end === -1 ? lines.length : end
      blocks.push({ kind: 'code', text: lines.slice(i + 1, stop).join('\n') })
      i = stop
    } else if (/^#{1,6} /.test(line)) {
      endParagraph()
      blocks.push({ kind: 'heading', text: line.replace(/^#+ /, '') })
    } else if (item) {
      endParagraph()
      const kind = item[1] ? 'ul' : 'ol'
      const last = blocks.at(-1)
      // Only a blank line or other text ends a list, so neighbouring items join up.
      if (last?.kind === kind && lines[i - 1]?.trim()) last.items.push(item[2] ?? '')
      else blocks.push({ kind, items: [item[2] ?? ''] })
    } else if (line.trim()) paragraph.push(line)
    else endParagraph()
  }
  endParagraph()
  return blocks
}

export function Prose({ text, className = '' }: { text: string; className?: string }) {
  return (
    <div className={`max-w-prose space-y-3 ${className}`}>
      {parseProse(text).map((block, i) => {
        switch (block.kind) {
          case 'code':
            return <CodeBlock key={i} code={block.text} />
          case 'heading':
            return (
              <h3 key={i} className="pt-3 text-xl font-bold">
                <Inline text={block.text} />
              </h3>
            )
          case 'p':
            return (
              <p key={i}>
                <Inline text={block.text} />
              </p>
            )
          default: {
            const List = block.kind
            return (
              <List
                key={i}
                className={`space-y-1.5 pl-5 marker:text-brand ${block.kind === 'ul' ? 'list-disc' : 'list-decimal'}`}
              >
                {block.items.map((item, j) => (
                  <li key={j}>
                    <Inline text={item} />
                  </li>
                ))}
              </List>
            )
          }
        }
      })}
    </div>
  )
}

export function CodeBlock({ code }: { code: string }) {
  return (
    <pre
      // Focusable so that keyboard users can scroll it.
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      className="overflow-x-auto rounded-lg bg-editor px-4 py-3 font-mono text-sm leading-relaxed text-editor-text"
    >
      {code.trimEnd()}
    </pre>
  )
}

export function Inline({ text }: { text: string }): ReactNode {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((part, i) => {
    if (part.startsWith('`') && part.length > 1)
      return (
        <code key={i} className="rounded bg-ink/7 px-1 py-0.5 font-mono text-[0.9em]">
          {part.slice(1, -1)}
        </code>
      )
    if (part.startsWith('**') && part.length > 2) return <strong key={i}>{part.slice(2, -2)}</strong>
    return <Fragment key={i}>{part}</Fragment>
  })
}
