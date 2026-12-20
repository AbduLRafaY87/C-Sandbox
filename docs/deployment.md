# Going live

Work through this in order. It takes about an hour, plus the time your email service needs to verify your domain.

You need four accounts, and you create them yourself:

| Service | What for | Required? |
| --- | --- | --- |
| [Supabase](https://supabase.com) | Accounts, database and server functions | Yes |
| [Judge0](https://judge0.com), hosted or your own server | Running students' code | Yes, or Run and Submit stay switched off |
| Netlify, Cloudflare Pages or Vercel | Serving the website | Yes |
| An email (SMTP) service | Letting students recover their progress | No, but recommended |

Never paste a secret into chat, a commit or a `VITE_` variable.

## 1. Back up the answer key

`data/private/` is not in Git. Copy it somewhere private before you do anything else. Without it, students can't submit.

## 2. Create the Supabase project

1. Create a project in a region close to your students.
2. In **Authentication**, turn on **Anonymous sign-ins**.
3. In **Authentication → Rate limits**, raise the anonymous sign-in limit. The default is **30 per hour for each network
   address**, and a computer lab usually shares one address. With 60 students in a lab, use at least 100.
4. Leave **CAPTCHA off**. The app does not send CAPTCHA tokens yet, so turning it on would stop every new student from joining.
5. Check that **Confirm email** is **on**. If it is off, an address is linked without any proof that the student owns it.

## 3. Load the database

On the computer that has `data/private/`:

```bash
npm run curriculum
supabase login
supabase link --project-ref your-project-ref
supabase db push --include-seed
```

Check it in the SQL editor. The result must be `103 | 103 | 560 | 25`:

```sql
select (select count(*) from problems), (select count(*) from problem_keys),
       (select count(*) from problem_tests), (select count(*) from lessons);
```

## 4. Set the secrets and deploy the functions

Create a **new** encryption secret. Do not reuse the local one, and keep a safe copy:

```bash
node -e "console.log('1:' + require('crypto').randomBytes(32).toString('base64'))"
```

```bash
supabase secrets set JUDGE0_API_URL=https://your-judge0 JUDGE0_API_KEY=your-key AI_KEY_ENCRYPTION_SECRET=1:your-secret
supabase functions deploy
```

For the free service in the README, use `JUDGE0_API_URL=https://api.onlinecompiler.io/api/judge0` and its key. For RapidAPI, also set `JUDGE0_AUTH_HEADER=X-RapidAPI-Key`.

**Choosing a Judge0 plan.** One Run is one submission. One Submit is one submission for each hidden test, which is 6 on average
and up to 13 for a big challenge. A class of 60 students who each make 10 runs and 5 submits in a lab uses about 2,400.

## 5. Publish the website

Connect the GitHub repository to your host with these settings:

| Setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Output folder | `dist` |
| Node version | 22 or later |
| `VITE_SUPABASE_URL` | Your project's URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | The key that starts with `sb_publishable_` |

The security headers and the page routing are already in the repository: `public/_headers` and `public/_redirects` for Netlify
and Cloudflare Pages, and `vercel.json` for Vercel. They allow connections to `*.supabase.co` only. If you use a custom domain
for Supabase, add it to `connect-src` in **both** `public/_headers` and `vercel.json`.

Then set **Authentication → URL configuration → Site URL** in Supabase to your website's address.

## 6. Switch on email recovery (recommended)

Until you do this, a student who clears their browser data loses their progress, and the profile page says so.

Supabase's built-in email is **not enough**: it sends 2 messages an hour, and only to members of your own team. So:

1. Set up an SMTP service under **Authentication → Emails → SMTP settings**.
2. Paste `supabase/templates/link-email.html` into the **Change email address** template, and `supabase/templates/sign-in.html`
   into **Magic link or OTP**. Both must contain `{{ .Token }}`, because the app asks for a code and not for a link.
3. Raise the email rate limit to suit your class.
4. Set `VITE_EMAIL_RECOVERY=on` at your website host and publish again.
5. Test it with your own address, in two different browsers.

## 7. Try it as a student

Use a private browser window on a phone and on a laptop:

- [ ] Enter a name. You arrive in the Playground.
- [ ] Open C003. **Run** shows output, and a correct **Submit** earns 50 XP.
- [ ] Submit the same answer again. It earns nothing.
- [ ] Reload the page. Your name and progress are still there.
- [ ] Your name appears on the leaderboard.
- [ ] Open a lesson, and run its example.
- [ ] Link your email, then sign in with it in another browser.
- [ ] Connect an AI key, ask for a hint, then disconnect it.

Delete the test accounts afterwards in **Authentication → Users**.

## Looking after it

- **Offensive names:** see "Look after the leaderboard" in the [README](../README.md).
- **Old guest accounts:** Supabase does not remove them. This deletes guests who joined over 90 days ago and never submitted
  anything. Run the `select` first to see how many there are:

  ```sql
  select count(*) from auth.users u
  where u.is_anonymous and u.created_at < now() - interval '90 days'
    and not exists (select 1 from public.submissions s where s.user_id = u.id);

  delete from auth.users u
  where u.is_anonymous and u.created_at < now() - interval '90 days'
    and not exists (select 1 from public.submissions s where s.user_id = u.id);
  ```

- **After changing problems or lessons:** run step 3 again. It updates the content and keeps all student results.
- **After changing functions:** run `supabase functions deploy`.
- **AI models retire.** If students see "The AI model this site uses is not available", set `AI_OPENAI_MODEL` or
  `AI_GEMINI_MODEL` to a current one.
- **Backups:** check what your Supabase plan includes. The free plan may pause a project that nobody uses.
