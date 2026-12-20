# C-Sandbox

A C programming practice and learning platform for a university exam, built around the course's own lab
manuals. Built by **Abdul Rafay**.

## Status

| Milestone | State |
| --- | --- |
| 0. Manual audit, question blueprint | Done |
| 1. Onboarding, profiles, design system, navigation, topic map | Done |
| 2. C editor, scratch pad and real code execution | Done |
| 3. 100 problems, 3 big challenges, saved progress and XP | Done |
| 4. Leaderboard, weekly ranking and badges | Done |
| 5. 25 lessons, topic status and suggestions | Done |
| 6. AI companion with the student's own key (OpenAI or Google Gemini) | Done, but not yet tried with a real key |
| 7. Email recovery, accessibility, hosting setup and release checks | Done locally; not deployed yet |

The app says plainly where a feature is not ready. It contains no fake data.

## Stack

React 19, TypeScript, Vite, Tailwind CSS 4, React Router, CodeMirror 6, Supabase (Auth, Postgres, Row Level Security,
Edge Functions), and Judge0 for running code.

## Run it locally

You need Node.js 22 or later, [Docker](https://docs.docker.com/get-started/get-docker/) and the
[Supabase CLI](https://supabase.com/docs/guides/local-development).

```bash
npm install
supabase start             # first run downloads images; applies migrations and seed data
cp .env.example .env.local # then fill in the two values below
npm run dev                # http://localhost:5173
```

`supabase status` prints the values for `.env.local`:

| Variable | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | API URL (`http://127.0.0.1:56721` locally) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | The **publishable** key, starting `sb_publishable_` |

Never put a secret or service-role key in a `VITE_` variable: those values are built into the public site.
The app refuses to start if it finds one. Local ports are in the 567xx range so that C-Sandbox can run beside
other Supabase projects.

## Turn on the code runner

Student code never runs on this project's servers. Two Edge Functions, `execute-code` and `submit-solution`, send it to a
[Judge0](https://judge0.com) instance, or a service with the same API. Until one is configured, Run and Submit say so and check nothing.

Create `supabase/functions/.env` (git-ignored), then restart with `supabase stop` and `supabase start`:

| Secret | Value |
| --- | --- |
| `JUDGE0_API_URL` | Your Judge0 address. Required |
| `JUDGE0_API_KEY` | Its key, if it needs one |
| `JUDGE0_AUTH_HEADER` | Header for the key. Default `X-Auth-Token`; use `X-RapidAPI-Key` for RapidAPI |
| `JUDGE0_C_LANGUAGE_ID`, `JUDGE0_CPP_LANGUAGE_ID` | Optional. By default the newest GCC for each language is found automatically |

**Free, without a server:** [OnlineCompiler.io](https://onlinecompiler.io/pricing) has a free plan and answers Judge0's API. Create
a key there, then set:

```bash
JUDGE0_API_URL=https://api.onlinecompiler.io/api/judge0
JUDGE0_API_KEY=your-key
```

The app recognises the address and adapts. Know the differences:

- It compiles with GCC 15 in C23 mode, not C17. In C23, `bool`, `true` and `false` are keywords, and `void f()` takes no
  arguments. `npm run problems:verify -- --fixed-compiler` checks every problem and lesson with these settings.
- The free plan (December 2026) allows 100,000 runs a month, 60 a minute and 4 at once, for the whole site. Each hidden test is a
  run, so about 10 students can press Submit in the same minute. Others are asked to try again.
- Students' code is sent to that company.

`https://ce.judge0.com` needs no key and is handy for light local testing. Do not point a live class at it: nothing promises it
will stay open, and it stopped accepting programs for a while on 20 December 2026. Each Submit uses one submission per hidden test.

## Turn on the AI companion

Optional. Students connect their own OpenAI or Google Gemini key on their profile page, and their provider bills them. Your
part is one encryption secret, which protects the stored keys. Create it once:

```bash
node -e "console.log('AI_KEY_ENCRYPTION_SECRET=1:' + require('crypto').randomBytes(32).toString('base64'))"
```

Put the line in `supabase/functions/.env` and restart Supabase, or use `supabase secrets set` for a hosted project. Use a
different secret for each, keep a safe copy, and never commit it. If it is lost, students have to enter their keys again.

To replace it, add a second one after a comma, as in `1:<old>,2:<new>`. New keys use the last one, and old keys stay readable
until you remove theirs.

`AI_OPENAI_MODEL` and `AI_GEMINI_MODEL` override the default models, `gpt-6-luna` and `gemini-3.5-flash-lite`. You will need
this when a provider retires one.

## The private answer key

**This repository is public**, so hidden tests, reference solutions, editorials and trace answers live in
`data/private/`, which Git ignores. Nobody who clones the repository gets them, and **Git is not backing them up**: keep your
own private copy. With the folder in place, `npm run curriculum` writes `supabase/private/problem_keys.sql`, which
`supabase start` loads. Without it the site works, but Submit reports that a problem's tests are not ready.

To write or change problems, edit the text files in `data/private/authoring/` (the format is described at the top of
`scripts/import-problems.mjs`), then run:

```bash
npm run problems:import    # runs the solutions to generate expected outputs
npm run curriculum         # rebuilds the seed files and coverage matrix
npm run problems:verify
```

`npm run problems:verify` compiles every reference solution with GCC 14 in Docker and checks it against the samples and
hidden tests.

## Lessons

Lessons are public text files in `data/curriculum/lessons/`. The format is described at the top of `scripts/lesson-content.mjs`.
After editing one, run `npm run curriculum` and `npm run problems:verify`, which compiles every example and compares its output
with the lesson.

## Email recovery

Guests can link an email and sign in again on another device. It needs an email service, so it is off by default. Locally, set
`VITE_EMAIL_RECOVERY=on` in `.env.local`, and read the messages at http://127.0.0.1:56724, where every test email ends up.

## Go live

Follow [docs/deployment.md](docs/deployment.md). `npm run build` writes a static site to `dist/`, and the routing and security
headers for Netlify, Cloudflare Pages and Vercel are already set up. [docs/acceptance.md](docs/acceptance.md) lists what has
been checked, and what has not.

## Look after the leaderboard

Names are free text. To hide an offensive one, run this in the Supabase SQL editor. The student keeps their place and XP, and
others see "Hidden name":

```sql
-- Names are not unique, so look first.
select id, display_name, created_at from public.profiles where display_name = 'the name';
update public.profiles set name_hidden = true where id = 'the id from above';
```

Set it back to `false` once the name has been changed. Renaming alone does not undo it.

Weeks start on Monday at 00:00 Pakistan time. Rankings are calculated from the XP ledger each time, so nothing has to be reset.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run check` | Everything below, then a production build |
| `npm run lint` / `npm run typecheck` / `npm test` | Individual checks |
| `npm run curriculum` | Validate curriculum data and regenerate the coverage matrix and seed |
| `npm run problems:import` | Rebuild problems from `data/private/authoring/` (needs Docker) |
| `npm run problems:verify` | Check the answer key and lesson examples with real GCC (needs Docker and `data/private/`) |
| `npm run curriculum:check` | Fail if the data is invalid or the generated files are stale |

`npm test` needs no Docker: the security tests run the real migrations in an in-process Postgres. After changing
the schema, refresh the types with
`supabase gen types --lang typescript --local --schema public > src/types/database.ts`.

## Lab manuals

Curriculum content comes from PDFs in `docs/lab-manuals/`. They are git-ignored because they are course material.
See the [manual index](docs/curriculum/manual-index.md) and [coverage matrix](docs/curriculum/coverage-matrix.md).

## Troubleshooting

- **"C-Sandbox needs its database settings":** `.env.local` is missing or wrong. Restart `npm run dev` after editing it.
- **"We could not reach the server":** check that `supabase start` is running and the URL matches `supabase status`.
- **"Running code isn't set up on this site yet":** set `JUDGE0_API_URL`, as above.
- **"The code runner is not available":** the reason is in the function log (`docker logs supabase_edge_runtime_csanbox`).
- **"Too many new sign-ins":** Supabase limits anonymous sign-ins per IP address each hour. Change the limit in
  `supabase/config.jsonc` locally, or in the dashboard.
- **"Port is already allocated":** change the ports in `supabase/config.jsonc`, then update `.env.local`.

## More

[Going live](docs/deployment.md) · [Acceptance checklist](docs/acceptance.md) · [Architecture decisions](docs/architecture/decisions.md) · [Security](docs/architecture/security.md) · [Developer Info sources](docs/developer-page.md)
