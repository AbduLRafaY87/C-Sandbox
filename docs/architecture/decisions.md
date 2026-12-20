# Architecture decisions

| # | Decision | Reason |
| --- | --- | --- |
| D1 | React, TypeScript and Vite; Tailwind CSS 4 tokens; React Router; Supabase | The default stack in `CLAUDE.md`. The repository was empty, so nothing conflicted |
| D2 | TypeScript 6.0, not 7 | `typescript-eslint` 8.76 supports TypeScript below 6.1. Type-aware linting is worth more here than the newer compiler |
| D3 | C17 by default | The manuals name no standard but need at least C99. Planned flags: `-std=c17 -Wall -Wextra -lm` |
| D4 | Each problem declares its language: `c` or `cpp` | Lab 10 requires C++ strings. The six string problems (C095–C100) run as C++17; everything else is C. Needs the owner's confirmation before Milestone 3 |
| D5 | Curriculum lives in `data/curriculum/` and is validated by a script | Counts, topics and page references are checked by `npm run curriculum:check`, so "exactly 100" is enforced, not claimed |
| D6 | The anonymous account is created when the student submits a name, not on page load | Visitors who only look do not create auth users or use up the sign-in rate limit |
| D7 | Display-name rules are enforced in both the browser and a database constraint | The browser can be bypassed |
| D8 | RLS policies are tested with PGlite inside `npm test`, using the real migrations | Runs without Docker, so the security tests cannot be quietly skipped |
| D9 | Judge0 behind our own `CodeRunner` interface (Milestone 2) | Keeps the provider replaceable. Poll by token; Judge0's docs advise against `wait=true` |
| D10 | Judge0 submissions must set `enable_network: false` and explicit limits | Judge0's documented default allows network access |
| D11 | Comparing hidden-test output happens in our Edge Function | Expected output is never sent to the provider or to the browser |

Contracts for Supabase anonymous sign-in, Supabase API keys and Judge0 CE were checked against their
official documentation on 20 December 2026. Re-check before Milestones 2 and 6.
