# Architecture decisions

| # | Decision | Reason |
| --- | --- | --- |
| D1 | React, TypeScript and Vite; Tailwind CSS 4 tokens; React Router; Supabase | The default stack in `CLAUDE.md`. The repository was empty, so nothing conflicted |
| D2 | TypeScript 6.0, not 7 | `typescript-eslint` 8.76 supports TypeScript below 6.1. Type-aware linting is worth more here than the newer compiler |
| D3 | C17 by default | The manuals name no standard but need at least C99. Flags: `-std=c17 -Wall -Wextra -lm` |
| D4 | All 100 problems and 3 challenges are in C | Owner's decision. Lab 10 sets its string tasks in C++, so C095–C100 are C versions on `char` arrays. The runner and scratch pad still accept C++17, so students can do Lab 10's own exercises |
| D5 | Curriculum lives in `data/curriculum/` and is validated by a script | Counts, topics and page references are checked by `npm run curriculum:check`, so "exactly 100" is enforced, not claimed |
| D6 | The anonymous account is created when the student submits a name, not on page load | Visitors who only look do not create auth users or use up the sign-in rate limit |
| D7 | Display-name rules are enforced in both the browser and a database constraint | The browser can be bypassed |
| D8 | RLS policies are tested with PGlite inside `npm test`, using the real migrations | Runs without Docker, so the security tests cannot be quietly skipped |
| D9 | Judge0 behind our own `CodeRunner` interface | Keeps the provider replaceable. Poll by token; Judge0's docs advise against `wait=true` |
| D10 | Judge0 submissions must set `enable_network: false` and explicit limits | Judge0's documented default allows network access |
| D11 | Comparing hidden-test output happens in our Edge Function | Expected output is never sent to the provider or to the browser |
| D12 | Hidden tests, solutions, editorials and trace answers are kept out of Git | The repository is public. Committing them would publish the answer key however well the API hides it |
| D13 | Compiler messages after a failed Submit come from a second compile with empty input | Code such as `#include "/dev/stdin"` could otherwise pull a hidden input into an error message |
| D14 | Crash causes are read from exit codes (128 + signal) | Tested against a live Judge0 1.14, which runs programs through a shell and leaves `exit_signal` empty |
| D15 | Function problems are compiled inside a private `main()` | Students submit only the function. The wrapper must never contain test data, because their code can read the source file |
| D16 | Trace problems are graded without running code, and cannot be Run | Running the program would print the answer |
| D17 | Edge Function logic is plain TypeScript with its dependencies passed in | Grading, limits and leaks are tested in `npm test` without Deno, a network or a database |

Contracts for Supabase anonymous sign-in, Supabase API keys and Judge0 CE were checked against their
official documentation on 20 December 2026. Re-check before Milestones 2 and 6.
