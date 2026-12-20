import { useState } from 'react'
import { Link } from 'react-router'
import { LANGUAGE_LABEL, type Language } from './problems'
import { Workspace } from './Workspace'

const STARTERS: Record<Language, string> = {
  c: String.raw`#include <stdio.h>

int main()
{
    printf("Hello world\n");
    return 0;
}
`,
  cpp: `#include <iostream>
#include <string>
using namespace std;

int main()
{
    cout << "Hello world" << endl;
    return 0;
}
`,
}

export function ScratchPage() {
  const [language, setLanguage] = useState<Language>('c')
  return (
    <div className="flex flex-col lg:h-[calc(100dvh-4rem-1px)]">
      <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 px-4 py-3 sm:px-6">
        <h1 className="text-2xl font-bold tracking-tight">Scratch pad</h1>
        <p className="text-muted">Try anything. Nothing here is graded.</p>
        <Link to="/playground" className="ml-auto inline-flex min-h-11 items-center font-semibold hover:text-brand">
          All problems
        </Link>
      </div>
      <div className="flex min-h-0 flex-1 flex-col *:flex-1">
        <Workspace
          key={language}
          taskId={`scratch-${language}`}
          mode="program"
          language={language}
          starterCode={STARTERS[language]}
          samples={[]}
          languagePicker={
            <label className="flex items-center gap-2 font-semibold">
              Language
              <select
                value={language}
                onChange={(event) => setLanguage(event.target.value as Language)}
                className="min-h-9 rounded border border-editor-muted bg-editor px-2 font-mono text-editor-text"
              >
                {Object.entries(LANGUAGE_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          }
        />
      </div>
    </div>
  )
}
