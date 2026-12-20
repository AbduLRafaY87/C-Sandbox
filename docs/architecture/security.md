# Security

This file separates what is **in place** from what is **planned**, so nothing planned is mistaken for done.

## In place (Milestone 1)

- **Identity.** Supabase anonymous sign-in. Anonymous users hold the Postgres `authenticated` role, so
  policies compare `auth.uid()` with the row; they never treat "signed in" as enough.
- **Profiles.** Students can read and change only their own row. Column grants limit inserts to
  `id, display_name` and updates to `display_name`. Nobody can delete or reassign a profile from the browser.
- **Reference data.** `topics` and `manual_sources` are read-only to the browser roles.
- **Names.** Trimmed, 2–24 characters, with control, zero-width and bidirectional characters rejected by a
  database constraint. React escapes names on output.
- **Keys.** The browser uses only the publishable key. The app refuses to start with an `sb_secret_` key or
  a `service_role` token.
- **Tests.** `supabase/tests/rls.test.ts` runs the real migrations and checks these rules as two different users.

## Before going live

- Turn on CAPTCHA or Turnstile for anonymous sign-in. Supabase limits it to 30 requests per hour per IP by
  default, and a whole computer lab may share one IP, so the limit and CAPTCHA need tuning together.
- Anonymous users are not removed automatically. Schedule a clean-up of stale accounts.
- Anonymous accounts are not proof of identity. One person can create several, so leaderboards are casual.

## Planned

| Area | Rule | Milestone |
| --- | --- | --- |
| Code runner | Submitted code runs only in the sandbox provider. Network off; CPU, memory, process and output limits set. Credentials are server secrets | 2 |
| Hidden tests | Stored in a table with no browser grants and read only by the submit function. Responses carry totals and a safe category | 2–3 |
| XP | Written only by server code, in one transaction, with a unique key per user and problem | 3 |
| Source code | Not stored by default. Drafts stay in the browser, scoped to user and problem | 2–3 |
| Leaderboard | A view exposing name, avatar, XP and counts only; never emails or auth IDs | 4 |
| AI keys | AES-256-GCM in an Edge Function with nonce, tag and key version. Never returned, logged or placed in a URL. Delete removes the row | 6 |
