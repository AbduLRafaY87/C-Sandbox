/** A small C program whose input is whatever the student is typing. Decorative. */
export function NamePreview({ name }: { name: string }) {
  const shown = name.trim().slice(0, 24)
  const call = 'text-editor-call'
  const str = 'text-editor-string'
  return (
    <div className="max-w-xl overflow-hidden rounded-xl bg-editor font-mono text-sm leading-7 text-editor-text">
      <p className="border-b border-white/10 px-5 py-2 text-editor-muted">hello.c</p>
      <pre className="overflow-x-auto px-5 py-4 font-mono">
        <span className="text-editor-keyword">char</span> name[50];{'\n'}
        <span className={call}>printf</span>(<span className={str}>"What should I call you? "</span>);{'\n'}
        <span className={call}>fgets</span>(name, <span className="text-editor-keyword">sizeof</span>(name), stdin);{'\n'}
        <span className={call}>printf</span>(<span className={str}>"Hello, %s"</span>, name);
      </pre>
      <div className="border-t border-white/10 bg-black/25 px-5 py-4">
        <p>
          What should I call you? <span dir="auto">{shown}</span>
          <span className="ml-0.5 inline-block h-4 w-2 translate-y-0.5 animate-caret bg-editor-text" />
        </p>
        <p className="min-h-7 truncate text-white">{shown && `Hello, ${shown}`}</p>
      </div>
    </div>
  )
}
