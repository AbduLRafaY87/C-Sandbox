import { parser } from '@lezer/cpp'
import { highlightCode, tagHighlighter, tags as t } from '@lezer/highlight'

export interface Token {
  text: string
  className: string
}

const highlighter = tagHighlighter([
  { tag: [t.keyword, t.controlKeyword, t.modifier, t.typeName, t.standard(t.typeName)], class: 'tok-keyword' },
  { tag: [t.string, t.character, t.escape], class: 'tok-string' },
  { tag: [t.number, t.bool, t.null], class: 'tok-number' },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], class: 'tok-call' },
  { tag: [t.processingInstruction, t.meta], class: 'tok-meta' },
  { tag: t.comment, class: 'tok-comment' },
])

/** Splits C code into coloured pieces with the same parser the editor uses. */
export function highlight(code: string): Token[] {
  const tokens: Token[] = []
  highlightCode(
    code,
    parser.parse(code),
    highlighter,
    (text, className) => tokens.push({ text, className }),
    () => tokens.push({ text: '\n', className: '' }),
  )
  return tokens
}
