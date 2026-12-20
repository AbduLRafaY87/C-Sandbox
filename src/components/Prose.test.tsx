import { describe, expect, it } from 'vitest'
import { parseProse } from './Prose'

describe('parseProse', () => {
  it('separates headings, paragraphs and lists without needing blank lines', () => {
    expect(parseProse('### Title\nText one\nstill one.\n- a\n- b\n\n1. x\n2. y')).toEqual([
      { kind: 'heading', text: 'Title' },
      { kind: 'p', text: 'Text one still one.' },
      { kind: 'ul', items: ['a', 'b'] },
      { kind: 'ol', items: ['x', 'y'] },
    ])
  })
  it('keeps code exactly as written', () => {
    expect(parseProse('Before\n```\n- not a list\n\n    if (a)\n```\nAfter')).toEqual([
      { kind: 'p', text: 'Before' },
      { kind: 'code', text: '- not a list\n\n    if (a)' },
      { kind: 'p', text: 'After' },
    ])
  })
})
