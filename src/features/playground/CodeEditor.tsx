import { indentWithTab } from '@codemirror/commands'
import { cpp } from '@codemirror/lang-cpp'
import { HighlightStyle, indentUnit, syntaxHighlighting } from '@codemirror/language'
import { EditorState, Prec } from '@codemirror/state'
import { keymap } from '@codemirror/view'
import { tags } from '@lezer/highlight'
import { basicSetup, EditorView } from 'codemirror'
import { useEffect, useEffectEvent, useImperativeHandle, useRef, type Ref } from 'react'

export interface EditorHandle {
  replace(code: string): void
  /** The text the student has selected, or an empty string. */
  selection(): string
}

const theme = EditorView.theme(
  {
    '&': { height: '100%', fontSize: '15px', color: 'var(--color-editor-text)', backgroundColor: 'var(--color-editor)' },
    '&.cm-focused': { outline: 'none' },
    '.cm-scroller': { fontFamily: 'var(--font-mono)', lineHeight: '1.65' },
    '.cm-content': { caretColor: '#fff', padding: '12px 0' },
    '.cm-cursor': { borderLeftColor: '#fff', borderLeftWidth: '2px' },
    '.cm-gutters': { backgroundColor: 'var(--color-editor)', color: 'var(--color-editor-muted)', border: 'none' },
    '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: 'rgb(255 255 255 / 0.05)' },
    '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground': { backgroundColor: '#55383f' },
    '.cm-matchingBracket, &.cm-focused .cm-matchingBracket': { backgroundColor: '#55505f', color: '#fff' },
    '.cm-tooltip, .cm-panels': { backgroundColor: 'var(--color-night-raised)', color: 'var(--color-editor-text)', border: '1px solid var(--color-night-line)' },
    '.cm-tooltip-autocomplete ul li[aria-selected]': { backgroundColor: 'var(--color-brand)', color: '#fff' },
  },
  { dark: true },
)
const highlight = HighlightStyle.define([
  { tag: [tags.keyword, tags.typeName, tags.modifier, tags.controlKeyword], color: 'var(--color-editor-keyword)' },
  { tag: [tags.string, tags.character, tags.escape], color: 'var(--color-editor-string)' },
  { tag: [tags.number, tags.bool, tags.null], color: 'var(--color-editor-number)' },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], color: 'var(--color-editor-call)' },
  { tag: [tags.processingInstruction, tags.meta], color: 'var(--color-editor-meta)' },
  { tag: tags.comment, color: 'var(--color-editor-muted)', fontStyle: 'italic' },
])

export interface Props {
  ref?: Ref<EditorHandle>
  /** Used when the editor is created. Change it later through the handle. */
  initialCode: string
  label: string
  readOnly?: boolean
  onChange?: (code: string) => void
  onRun?: () => void
}

export default function CodeEditor({ ref, initialCode, label, readOnly = false, onChange, onRun }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView>(null)
  const changed = useEffectEvent((code: string) => onChange?.(code))
  const run = useEffectEvent(() => onRun?.())
  const firstCode = useEffectEvent(() => initialCode)

  useEffect(() => {
    if (!host.current) return
    const editor = new EditorView({
      parent: host.current,
      doc: firstCode(),
      extensions: [
        Prec.highest(
          keymap.of([
            {
              key: 'Mod-Enter',
              run: () => {
                run()
                return true
              },
            },
          ]),
        ),
        basicSetup,
        // Escape, then Tab, leaves the editor; the page tells keyboard users so.
        keymap.of([indentWithTab]),
        cpp(),
        indentUnit.of('    '),
        EditorState.tabSize.of(4),
        EditorState.readOnly.of(readOnly),
        EditorView.contentAttributes.of({ 'aria-label': label, spellcheck: 'false', autocapitalize: 'off', tabindex: '0' }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) changed(update.state.doc.toString())
        }),
        theme,
        syntaxHighlighting(highlight),
      ],
    })
    view.current = editor
    return () => {
      view.current = null
      editor.destroy()
    }
  }, [label, readOnly])

  useImperativeHandle(ref, () => ({
    replace(code) {
      const editor = view.current
      editor?.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: code } })
    },
    selection() {
      const state = view.current?.state
      return state ? state.sliceDoc(state.selection.main.from, state.selection.main.to) : ''
    },
  }))

  return <div ref={host} className="h-full min-h-0 overflow-hidden focus-within:ring-2 focus-within:ring-info focus-within:ring-inset" />
}
