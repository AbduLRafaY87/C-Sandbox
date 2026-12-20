import type { Language } from './runner.ts'

/** The manuals name no standard; see decision D3. -lm provides sqrt() and fabs() for the Lab 3 tasks. */
export const COMPILER_FLAGS: Record<Language, string> = {
  c: '-std=c17 -Wall -Wextra -lm',
  cpp: '-std=c++17 -Wall -Wextra',
}
