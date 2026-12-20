import { useCallback, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useServices } from '@/app/services'
import { LoadStatus } from '@/components/LoadStatus'
import { PageTitle } from '@/components/PageTitle'
import { useLoad } from '@/lib/use-load'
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
  const [params] = useSearchParams()
  const lesson = params.get('lesson')
  return lesson ? <LessonExample slug={lesson} /> : <FreeScratch />
}

/** A lesson's example, ready to run and change. Its draft is kept apart from the normal scratch pad. */
function LessonExample({ slug }: { slug: string }) {
  const { learning } = useServices()
  const load = useCallback(() => learning.lesson(slug), [learning, slug])
  const [state, retry] = useLoad(load)
  if (state.status !== 'ready')
    return (
      <div className="p-6">
        <LoadStatus
          label="Loading the example…"
          message={state.status === 'error' ? state.message : undefined}
          onRetry={retry}
        />
      </div>
    )
  if (!state.data || state.data.exampleOutput === null) return <FreeScratch />
  const { exampleCode, exampleInput, exampleOutput } = state.data
  return (
    <Frame title="Lesson example" hint="Run it, then change something and see what happens." back={`/learning/${slug}`} backLabel="Back to the lesson">
      <Workspace
        key={slug}
        taskId={`lesson-${slug}`}
        title="the lesson example"
        mode="program"
        language="c"
        starterCode={exampleCode}
        samples={exampleInput ? [{ input: `${exampleInput}\n`, output: exampleOutput }] : []}
      />
    </Frame>
  )
}

function FreeScratch() {
  const [language, setLanguage] = useState<Language>('c')
  return (
    <Frame title="Scratch pad" hint="Try anything. Nothing here is graded." back="/playground" backLabel="All problems">
      <Workspace
        key={language}
        taskId={`scratch-${language}`}
        title="your scratch pad"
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
              className="min-h-9 rounded-lg border border-night-line bg-night-raised px-2 font-mono text-editor-text"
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
    </Frame>
  )
}

interface FrameProps {
  title: string
  hint: string
  back: string
  backLabel: string
  children: ReactNode
}
function Frame({ title, hint, back, backLabel, children }: FrameProps) {
  return (
    <div className="flex flex-col lg:h-[calc(100dvh-4rem-1px)]">
      <PageTitle>{title}</PageTitle>
      <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 px-4 py-3 sm:px-6">
        <h1 className="text-2xl font-extrabold">{title}</h1>
        <p className="text-muted">{hint}</p>
        <Link to={back} className="ml-auto inline-flex min-h-11 items-center font-semibold hover:text-brand">
          {backLabel}
        </Link>
      </div>
      <div className="min-h-0 flex-1 lg:px-2.5 lg:pb-2.5">{children}</div>
    </div>
  )
}
