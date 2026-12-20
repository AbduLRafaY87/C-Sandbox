# Acceptance checklist

The checklist from section 11 of `CLAUDE.md`, checked on 20 December 2026 against a local Supabase, live Judge0 (GCC 14) and a
production build served with the real security headers. "Test" means an automated test in `npm test`.

## Not finished, or not proven

| Item | State |
| --- | --- |
| Hosted deployment | Not done. Everything ran locally. Follow [deployment.md](deployment.md) |
| A successful AI answer | Not seen. Both providers were reached with invalid test keys, and were refused correctly. This needs a real key |
| CAPTCHA for new accounts | Not supported. Rate limits are the only protection against mass sign-ups |
| Lab 7's missing string functions | Labs 8 and 10 refer to `strcpy`, `strcat` and `strcmp`, which the supplied Lab 7 does not teach. Nothing here requires them |
| C++ in Lab 10 | Deliberately not assessed (decision D4) |
| Manual check with a real screen reader | Not done. Only automated and keyboard checks were |
| Review by a teacher | The problems and lessons were checked by a compiler, not by a teacher |

## Onboarding and persistence

| Item | Evidence |
| --- | --- |
| Asks "What should I call you?" first | Test, browser |
| A name creates a profile linked to a Supabase user | Test, live database |
| A refresh restores profile and progress, and a returning student is not asked again | Test, browser |
| Renaming changes only the student's own profile | Test with two users |
| Guest limits are explained, and an upgrade path exists | Profile and welcome pages. Email linking tested live with real codes on two clients |

## Playground and question bank

| Item | Evidence |
| --- | --- |
| Exactly C001–C100 and B001–B003 | Test against the database, and `npm run curriculum:check` |
| Every manual topic is taught and assessed | [Coverage matrix](curriculum/coverage-matrix.md) |
| Samples, rules, tests, hints, explanation, difficulty and sources for each problem | Enforced by the import and check scripts |
| Every answer key and lesson example is correct | `npm run problems:verify`: 731 runs with GCC 14 |
| Run and Submit work | Live, including crashes, time, memory and output limits |
| Hidden tests never reach the browser | Tests on every reply, live leak attempts, and a scan of the bundle and repository |
| An outage never looks like success | Test |

## Progress and competition

| Item | Evidence |
| --- | --- |
| Attempts and solves belong to the right user | Test with two users |
| Only the server awards XP, and only once | Tests, a live race of three simultaneous submits, and a database constraint |
| The leaderboard exposes no private data | Test on the exact columns returned |
| Weekly scores use a real week | Test at the Monday boundary in Pakistan time |
| No fake users or statistics | None in the seed data |

## Learning

| Item | Evidence |
| --- | --- |
| A lesson for all 25 topics, with manual and page references | Test |
| Examples compile and print what the lesson says | 23 of 23 programs. The other 2 are plans in pseudocode |
| Suggestions come from real attempts | Tests on `my_topics` and `recommend` |

## AI and security

| Item | Evidence |
| --- | --- |
| A key is checked before it is saved | Test, live with both providers |
| Only encrypted keys are stored, and the browser never gets one back | Tests, live database search |
| Nobody can use another student's key | Test: a copied row does not decrypt |
| Delete works | Test, live |
| Keys are not in logs, URLs or browser storage | Tests, live log search |
| Prompts contain no hidden tests or other students' data | The function reads only public columns |

## Design and engineering

| Item | Evidence |
| --- | --- |
| Accessibility | axe-core: no WCAG 2.2 A/AA or best-practice findings on 11 views at desktop size and 10 at mobile size, including the welcome and sign-in screens |
| Keyboard use and reduced motion | The editor can be left with Escape then Tab. The stylesheet removes animations when reduced motion is requested |
| Mobile layout | No sideways scrolling on any page at 375 px |
| Logo is not distorted, and "Built by Abdul Rafay" is visible | Browser |
| Loading, empty, error and success states | Tests, and a simulated outage |
| Lint, types, tests and build pass | Also from a fresh clone without the private folder |
| No secrets in the repository | Scans before every commit |
