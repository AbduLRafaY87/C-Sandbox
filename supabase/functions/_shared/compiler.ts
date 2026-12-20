import type { Job, Language } from './runner.ts'

/** The manuals name no standard; see decision D3. -lm provides sqrt() and fabs() for the Lab 3 tasks. */
export const COMPILER_FLAGS: Record<Language, string> = {
  c: '-std=c17 -Wall -Wextra -lm',
  cpp: '-std=c++17 -Wall -Wextra',
}

const FILE: Record<Language, string> = { c: 'main.c', cpp: 'main.cpp' }

/**
 * For a service with a fixed compile command: asks for the same warnings from inside the source. The #line keeps every
 * line number the same as in the student's editor.
 */
export const withWarnings = ({ language, source }: Pick<Job, 'language' | 'source'>) =>
  `#pragma GCC diagnostic warning "-Wall"\n#pragma GCC diagnostic warning "-Wextra"\n#line 1 "${FILE[language]}"\n${source}`

/** Separates compiler warnings from what the program itself wrote to stderr. The compiler always writes first. */
export function splitWarnings(stderr: string): { warnings: string; rest: string } {
  const lines = stderr.split('\n')
  if (!/^main\.(c|cpp):/.test(lines[0] ?? '')) return { warnings: '', rest: stderr }
  let end = 1
  while (end < lines.length && /^(main\.(c|cpp):|In file included|\s+\S)/.test(lines[end] ?? '')) end++
  return { warnings: `${lines.slice(0, end).join('\n')}\n`, rest: lines.slice(end).join('\n') }
}
