# Security

This file separates what is **in place** from what is **planned**, so nothing planned is mistaken for done.

## In place

- **Identity.** Supabase anonymous sign-in. Anonymous users hold the Postgres `authenticated` role, so
  policies compare `auth.uid()` with the row; they never treat "signed in" as enough.
- **Profiles.** Students can read and change only their own row. Column grants limit inserts to
  `id, display_name` and updates to `display_name`. Nobody can delete or reassign a profile from the browser.
- **Email.** A guest can link an address only by entering a code sent to it. It is visible to its owner alone, and never on the
  leaderboard. The sign-in page does not reveal whether an address is registered.
- **Website.** A content security policy allows scripts from the site itself and connections to Supabase only. The site cannot
  be shown inside another page.
- **Reference data.** `topics` and `manual_sources` are read-only to the browser roles.
- **Names.** Trimmed, 2–24 characters, with control, zero-width and bidirectional characters rejected by a
  database constraint. React escapes names on output.
- **Keys.** The browser uses only the publishable key. The app refuses to start with an `sb_secret_` key or
  a `service_role` token.
- **Code runner.** Student code goes from an Edge Function to Judge0 and never runs on our servers. Network access is off,
  and CPU time, wall time, memory, stack, processes and output are limited. Runner credentials are server secrets.
- **Runner requests.** A valid user token is required. Code is limited to 32 KB and input to 8 KB. Each user gets 20 runs and
  10 submissions a minute; each network address gets 40 times that, because a whole lab may share one. Addresses are stored
  only as keyed hashes.
- **Answer key.** `problem_keys` and `problem_tests` have no browser grants and no policies. A submission returns a verdict
  and totals. The editorial is sent only with an accepted answer. The key is also kept out of this public repository.
- **Progress and XP.** Browsers can only read their own rows in `submissions`, `problem_progress` and `xp_ledger`. All writes go
  through `record_submission`, which only the submit function can call, after it has graded the code itself. The ledger is
  append-only and allows one award per student and problem.
- **Leaderboard.** Browsers cannot read other students' rows. The `leaderboard` function returns places, names, avatars, XP and
  counts only: no ids, emails or times. `my_standing` returns numbers about the caller. The internal `standings` function, which
  does contain ids, cannot be called by any browser role. Only the site owner can set `name_hidden`.
- **Explanations.** `my_editorial` returns text only to a student who has solved that problem.
- **What the runner provider sees.** Code, program input and compiler flags. Never expected outputs, names or user ids.
- **Source code.** Not stored on our servers. Drafts stay in the browser, separated by student and problem.
- **AI keys.** Encrypted with AES-256-GCM in an Edge Function before they are stored, with a new nonce each time and a version
  number. The secret exists only in function secrets. The student's id and the provider are authenticated with the key, so a
  row copied to another account does not decrypt. No browser role can read the table. `my_ai_key` returns only the provider,
  the last four characters and the date. Disconnecting deletes the row.
- **AI keys in transit.** A key leaves the browser once, when it is tested or saved. It is never put in a URL, browser storage
  or a log. Provider error messages are dropped, not passed on, because OpenAI's repeat part of the key.
- **What the AI provider sees.** The question, earlier turns of the open chat, the student's code and latest result, and the
  public problem text. Never hidden tests, solutions, explanations, names, user ids or other students' data.
- **AI answers.** Shown as text, never as HTML, and they cannot run anything, submit code or affect XP.
- **Failures.** Provider errors are logged without code or keys, and never become a pass.
- **Tests.** `supabase/tests/` runs the real migrations as different users, and checks grading, limits and leak attempts.

### Known limits

- A student can learn a little about hidden tests by submitting many variations and watching the totals. The submission limit
  slows this down but cannot prevent it.
- Drafts are readable by anyone using the same browser profile.

## Before going live

- Follow [deployment.md](../deployment.md). Three settings matter most: **Confirm email on**, a higher anonymous sign-in limit for
  shared lab networks, and **CAPTCHA off**, because the app does not send CAPTCHA tokens yet.
- Without CAPTCHA, the rate limit is the only barrier against someone creating many guests. Adding Cloudflare Turnstile is the
  natural next step if that happens.
- Anonymous users are not removed automatically. The guide has a clean-up query.
- Anonymous accounts are not proof of identity. One person can create several, so leaderboards are casual.

**Visitor statistics.** The live site uses Vercel Web Analytics, loaded from our own address, so the content security policy
needs no exception. It counts page visits without cookies. Search text and filters are removed from the address first, and no name, code or
account detail is sent.
