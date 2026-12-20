# C-Sandbox — Product Brief, Build Plan, and Claude Code Instructions

> **Project owner:** Abdul Rafay  
> **Repository:** https://github.com/AbduLRafaY87/C-Sandbox  
> **Institutional brand reference:** Ghazali University School of Technology (GHU Tech) logo supplied by the owner  
> **Primary purpose:** Help students prepare for a university-level C programming exam through structured practice, an online C playground, learning resources, progress tracking, and friendly competition.

This file is the source of truth for the product requirements. Read it completely before making architectural or implementation decisions. Do not reduce this project to a generic coding dashboard or a static UI mockup. It must become a working, secure, data-backed learning product.

---

## 1. Product vision

Build a polished C programming learning and practice platform where a student can:

1. Open the website and be welcomed with **“What should I call you?”**
2. Enter a display name and immediately begin, without being forced through a lengthy registration form.
3. Practice exactly **100 curriculum-aligned problems**, progressing from foundations to advanced university-level exercises.
4. Attempt exactly **3 larger, integrated challenge questions** that combine concepts and moderate mathematical/logical reasoning.
5. Compile and run C code in a browser-based playground, submit solutions against test cases, and understand why a solution passed or failed.
6. See personal progress saved to the database.
7. Compete in a transparent, healthy leaderboard with other students.
8. Learn topic by topic using explanations and examples based on the supplied lab manuals.
9. Optionally connect their own AI provider API key and ask for hints, concept explanations, debugging help, and feedback.

The platform should feel like an engaging academic product with a distinctive identity—not a clone of a default coding sandbox, a generic admin dashboard, or a template-heavy SaaS product.

### Product principles

- **Learning before leaderboard position.** Competition should encourage consistency and mastery, not make weaker students feel embarrassed.
- **Real functionality.** Buttons, editor actions, progress indicators, filters, submissions, and AI controls must work. Do not ship decorative controls that do nothing.
- **Curriculum fidelity.** The actual lab manuals are the authority for the course scope. Do not invent a syllabus or silently omit a topic.
- **Fast first use.** Ask for a name first. Do not make the user configure an account, editor, or AI key before they can solve the first problem.
- **Security by design.** Never execute submitted C code in the application server process. Never expose service credentials, hidden test cases, or stored AI keys to the browser.
- **Honest feedback.** A failed test should explain what happened without revealing hidden test inputs or outputs. Do not fake a successful compile or submission when the execution provider is unavailable.
- **Accessible and responsive.** Desktop coding should be excellent; smaller screens should remain usable, including the editor and navigation.

---

## 2. Repository and source-material intake

The owner supplied this repository URL:

`https://github.com/AbduLRafaY87/C-Sandbox.git`

The repository appeared **empty** when checked on 20 December 2026. Treat it as a clean implementation unless a fresh `git status`, `git log`, or remote inspection shows that the owner has since added work. Never assume it is still empty without checking the local clone.

### 2.1 Lab manuals are required inputs

The owner showed a screenshot of these PDF filenames. The screenshot is only a filename reference; it is **not** the PDF content. The owner will provide the actual PDFs to Claude Code. Ask the owner to place the original PDFs in `docs/lab-manuals/` in the project before generating final question content.

Visible filenames (preserve the original names when indexing them):

- `PF_LabManual_01_Fall-2026.pdf`
- `pspf_lab02.pdf`
- `PSPF Lab 02 Manual Fall 2026.pdf`
- `PSPF Lab 04 - Fall 2026.pdf`
- `PSPF Lab 05 Manual Fall 2026 (1).pdf`
- `PSPF Lab 06 - Fall 2026 (1).pdf`
- `PSPF Lab 07 - Fall 2026.pdf`
- `PSPF Lab 08 Fall 2026 (1).pdf`
- `PSPF Lab 09 Manual Fall 2026 (1).pdf`
- `PSPF Lab 10 Fall 2026.pdf`

Important intake rules:

- There are two Lab 02-looking files. Compare their actual contents, page counts, and revision details. They may be duplicates or different versions. Do not discard either based on its filename alone.
- The screenshot does not show a Lab 03 PDF. Do not invent Lab 03 material. If the manuals reveal a syllabus gap, flag it in the curriculum audit and ask the owner whether another manual exists.
- Do not assume the course expansion, C standard, compiler, or topic sequence from the filenames. Extract those details from the actual manuals where possible.
- If a PDF is scanned or has diagrams/tables that text extraction misses, inspect its page images. Do not produce questions from unreadable or missing pages and pretend the content was checked.
- Keep the source PDFs unchanged. Never commit the PDFs unless the owner specifically asks for them to be in the public repository. They may be course materials with distribution restrictions.

### 2.2 Required curriculum audit before final content authoring

Once the PDFs are present:

1. List every PDF and record its filename, file size, page count, and SHA-256 checksum in an intake manifest.
2. Extract text with page boundaries preserved. Use visual page inspection for scanned content, diagrams, flowcharts, or tables where extraction is incomplete.
3. Compare the two Lab 02 files. Record whether they are identical, near-identical, or materially different.
4. Create `docs/curriculum/manual-index.md` containing, for every manual:
   - Exact filename and title as printed in the PDF.
   - Page count and any unreadable/missing pages.
   - Topics and subtopics, with page references.
   - C language constructs, syntax, terminology, and conventions taught.
   - Learning objectives and practical skills implied by the exercises.
   - Any compiler, standard, or restrictions explicitly stated.
5. Create `docs/curriculum/coverage-matrix.md` mapping all course topics to the 100 practice problems, the 3 large challenges, and the Learning tab lessons.
6. Identify topics that appear in multiple manuals and topics that appear only once. Avoid excessive repetition while still reinforcing foundational concepts.
7. Identify any topic that cannot be assessed reliably through the chosen automated test format. Propose a suitable alternative assessment mode rather than omitting it silently.
8. Only after this audit should the final problem bank and lesson content be considered complete.

**The manuals are the primary authority.** You may use general C knowledge to make explanations clearer, correct obvious typographical errors in authored content, and build technically valid test cases. Do not silently change the course's terminology, expected approach, or scope. Clearly label optional enrichment that is not explicitly covered by the manuals.

---

## 3. Recommended implementation architecture

The repository is empty, so use this as the default architecture unless fresh repository inspection or a concrete technical constraint justifies a change. Explain any significant deviation in `docs/architecture/decisions.md`.

### Frontend

- React + TypeScript + Vite.
- Tailwind CSS for tokens and layout, with reusable custom components. A component library may be used selectively, but do not let default component styling determine the product identity.
- React Router for the three main areas and problem/lesson detail routes.
- CodeMirror 6 for the C editor. It is a good fit for this product because its official project documents accessibility and mobile support. Do not choose Monaco by default without accounting for its documented lack of mobile-browser support.
- Lucide icons (or an equivalent maintained icon set) with clear labels/tooltips. Avoid obscure icon-only controls.
- Keep application state typed and organized by feature. Avoid putting the entire app in one component or one giant context.

### Backend and persistence

- Supabase Auth, PostgreSQL, Row Level Security (RLS), and Supabase Edge Functions.
- Use anonymous Supabase authentication at first launch so users can start with only a display name. Store their progress against the authenticated user UUID.
- Offer an optional account-upgrade/linking path later (for example email OTP or OAuth) so users can recover their progress on another device.
- Explain the anonymous-account limitation honestly: an anonymous account is not recoverable after the user signs out, clears site data, or switches devices unless they link a permanent identity. Do not make it sound like a full cross-device account.
- Never place the Supabase service-role/secret key in frontend code. Frontend uses only the publishable key and authenticated Supabase session. Enforce least-privilege RLS on all exposed tables.
- Keep schema changes in versioned SQL migrations. Do not rely on undocumented manual dashboard edits.

### C code execution

Use a dedicated code-execution service behind a server-side adapter. **Judge0 CE is the recommended first integration** because it is designed for online judges and supports sandboxed compilation/execution and configurable limits. Keep the provider behind an interface so it can later be replaced or self-hosted.

Required rules:

- The browser sends source code and input to a server-side Edge Function; the function authenticates the user, validates payload size, rate-limits the request, and forwards it to the configured Judge0 endpoint.
- Configure the execution provider URL and any required provider token using server-side environment secrets (for example `JUDGE0_API_URL` and `JUDGE0_API_KEY`). Never put provider credentials in a `VITE_` variable or frontend bundle.
- Do not execute arbitrary submitted C code with Node `child_process`, shell commands, PHP, or another process inside the main application server or Edge Function runtime.
- Use provider-level CPU/time, memory, process, and output limits. Do not allow arbitrary network access or multi-file uploads in the initial MVP unless there is a specific course requirement.
- Discover and configure the actual C compiler/language ID from the selected runner. Choose the C standard based on the manuals. If the manuals do not specify one, document the chosen default (prefer a current widely supported C standard such as C17) and use consistent compiler flags.
- Separate **Run** from **Submit**:
  - Run: compile and execute against the user's custom stdin and/or visible sample cases. Show stdout, stderr, compilation errors, and exit status.
  - Submit: run the problem's hidden test set server-side and return only aggregate results (for example passed/total and a safe failure category). Never send hidden test input, expected output, or the hidden-test table to the browser.
- Handle asynchronous judge status polling, provider timeouts, unavailable provider, malformed output, and rate-limit responses. Show honest error states and allow a safe retry.
- Do not store every source-code submission by default. If submission history is stored, explain what is stored, restrict access to the owner, and set a sensible retention approach.
- If execution credentials/provider are not configured, show a setup-required state. Do not return fake “Accepted” results.

### AI assistant

Use a provider-adapter design. A key for one AI provider is not interchangeable with a key for another, so the UI must ask the user to choose a provider before entering a key.

- Initial provider support should be limited to the providers Claude can implement and verify using their current official API documentation. Gemini and OpenAI are reasonable initial providers; keep the adapter pattern extensible. Do not claim a provider is supported until its key can be validated and its chat request works end-to-end.
- The user enters their own provider API key in Settings or the assistant setup flow. Offer a **Test key** action before saving.
- Save the key to the database only as authenticated ciphertext. Encrypt/decrypt in a server-side function using an application encryption secret stored only in Supabase Edge Function secrets (for example AES-256-GCM with nonce, authentication tag, and key version). Never store plaintext API keys, return plaintext keys from reads, or send them to analytics/logging.
- The frontend may receive only safe metadata such as provider, masked last four characters, created/updated time, and connection status.
- AI chat must go through an authenticated Edge Function. The function reads the encrypted credential, decrypts it server-side, calls the selected provider, and returns the assistant response. The provider key must never be sent back to the browser after the save request.
- Add **Disconnect / Delete key** functionality. Deletion must remove the stored ciphertext and related metadata.
- Avoid putting secrets in URL query strings, error messages, console output, telemetry, or browser storage. Redact provider error payloads if they can echo request headers or keys.
- Keep the user's API key isolated by user ID. A user must never be able to access another user's credential, ciphertext, or chat history.
- The key is the user's responsibility and usage may incur charges with their provider. Explain this before they save it.
- AI assistant modes should support:
  1. Give me a hint (small nudge, not the full answer).
  2. Explain this concept in simple terms.
  3. Explain this compiler/runtime error.
  4. Review my approach or code.
  5. Help me break this problem into steps.
- By default, guide rather than dump a complete solution. Do not send hidden test data, private answer keys, or other users' data in the AI prompt. Include a visible disclosure when AI assistance is being used.
- Never fabricate the result of running code. The AI may reason about code, but only the judge service can report actual execution results.

---

## 4. Core product navigation

The main navigation has exactly three primary areas:

1. **Playground** — the C coding workspace and 100-problem library, including the 3 large challenges.
2. **Competition** — the leaderboard, rankings, milestones, and fair scoring explanation.
3. **Learning** — topic-wise explanations, examples, small checks for understanding, and links to relevant practice problems.

A profile/settings menu may be present, but do not add more competing top-level product tabs. The AI assistant can open as a panel, drawer, or modal from any of the three areas.

### 4.1 First-visit onboarding

On a first visit, show a polished welcome screen or compact full-screen onboarding panel using the supplied GHU Tech brand identity.

Required copy:

- Greeting/heading: **“Welcome to C-Sandbox”** (the final product name can be refined, but keep C-Sandbox as the working name).
- Main question: **“What should I call you?”**
- A single name input with an example placeholder such as `e.g. Rafay`.
- Primary action: **“Let's start”**.

Behaviour:

1. Create/restore the user's Supabase anonymous session.
2. Validate and normalize the display name (trim whitespace, reasonable length such as 2–24 characters, block empty/control-only names, escape rendered output).
3. Save a profile row linked to `auth.uid()`.
4. Continue into the Playground dashboard.
5. On later visits, restore the session/profile and show a personalized greeting rather than asking again.
6. If the user chooses a duplicate display name, allow it; use the account UUID as identity, not the display name. Generate an optional avatar color/shape deterministically from the profile ID.
7. Provide an optional profile route to edit the display name.
8. Explain that guest progress is tied to this browser session until the user links a permanent sign-in method.

No email or password should be mandatory for the first interaction.

### 4.2 Playground experience

The Playground should make it obvious what to do next and make starting a problem feel easy.

Recommended desktop layout:

- A compact problem navigator on the left with search, topic filters, difficulty filters, completion state, and a clear problem count.
- A central problem panel containing title, difficulty, topic tags, estimated time, statement, constraints, input/output format, examples, and hints.
- A code workspace containing the CodeMirror editor, language/compiler indicator, Run button, Submit button, Reset button, and a console/test-results panel.
- A clear success/failure state with test progress and a next-step action.

On smaller screens, stack these areas cleanly. Keep Run and Submit easy to find. Do not squeeze a desktop three-column layout into a phone.

Problem library requirements:

- Exactly **100 standard practice problems**, with stable IDs `C001` through `C100`.
- Exactly **3 larger integrated challenges**, with stable IDs `B001` through `B003`.
- Show clear progress such as `17 / 100 completed` and `1 / 3 big challenges completed`.
- Filters: all, not started, attempted, solved; topic; difficulty; and manual/lab source where useful.
- Search by title, topic, and tags.
- Random practice / next recommended problem is a useful optional action.
- Save drafts locally for convenience and persist a draft only if it is safe and clearly scoped to the current user/problem. Do not mistake a local draft for an accepted submission.

Every standard problem needs:

- Stable ID, slug, title, concise learning objective, topic, subtopic, difficulty, and estimated time.
- Manual source (`manual_id`, page number or page range) and tags.
- Clear problem statement with no ambiguous requirements.
- Input format, output format, constraints, and at least one valid sample input/output pair.
- Starter code containing the expected function/main structure where appropriate.
- Visible sample tests and separate hidden tests.
- At least one progressive hint; ideally a hint ladder from gentle nudge to stronger direction.
- Editorial/explanation that teaches the reasoning and explains common mistakes.
- Test cases that cover normal values, boundary cases, and invalid/edge conditions where applicable.
- A declared difficulty rationale so that “easy / medium / hard” is consistent across the bank.

Use a balanced mix of problem styles where the manuals support them: implement a solution, complete a function, trace code/output, correct a bug, reason about conditions/loops, process input, and combine multiple concepts. Do not force a topic or construct that the manuals do not cover. If an item is not naturally auto-gradable, create an appropriate guided activity/quiz type rather than pretending a hidden C test can assess it.

### 4.3 The 3 larger challenges

Create exactly **3 substantial university-level questions**. These are not merely three longer beginner exercises.

Design requirements:

- Each combines multiple topics that are explicitly taught across the manuals.
- Each requires breaking a larger requirement into smaller steps, selecting a data representation, planning logic, and validating edge cases.
- Include moderate mathematical or logical reasoning: arithmetic patterns, totals, averages, comparisons, matrices, rates, scoring, number properties, or other ideas only where consistent with the manuals.
- Keep the mathematics accessible to a university first-year C student. The difficulty should come from reasoning and decomposition, not advanced mathematics or algorithms outside the course.
- Each should take approximately 25–45 minutes for a prepared student, subject to the content discovered in the manuals.
- Provide a scenario, full specification, constraints, input/output examples, subtasks or milestones, progressive hints, a marking rubric, and hidden tests.
- Include edge cases and larger test data. The three questions should test different combinations of skills rather than repeating the same template.
- The problem text must be unambiguous and solvable using only constructs covered in the manuals (unless a clearly labelled extension is approved).

Do not write the actual 3 challenge statements until the manuals have been audited. The desired mathematical flavour is a requirement, not permission to invent an unrelated syllabus.

### 4.4 Submission feedback

A submission result should distinguish at least:

- Accepted (all hidden tests passed).
- Wrong answer.
- Compilation error.
- Runtime error / abnormal exit.
- Time limit exceeded.
- Memory limit exceeded (if reported by the runner).
- Execution service unavailable / rate limited.

For wrong answers, provide useful safe feedback such as `7 of 10 tests passed` and a category if known. Never reveal hidden inputs or expected outputs. Keep the message encouraging and specific: e.g. “You're close — 7/10 tests passed. Re-check your boundary conditions.”

---

## 5. Healthy competition and scoring

The Competition area should motivate users without encouraging spam submissions, cheating, or unhealthy comparison.

### Recommended first-version scoring

Award points for **first accepted completion of a unique problem**, not for every attempt:

- Easy: 50 XP.
- Intermediate: 100 XP.
- Advanced: 150 XP.
- Each large challenge: up to 300 XP, with the exact award tied to its rubric and awarded once when accepted.

These values are initial design values and may be tuned after the manuals determine difficulty distribution. Store awards in an immutable/server-controlled XP ledger.

Rules:

- Re-submitting a problem already solved must not award XP again.
- Attempts and debugging are not punished; a student should be free to learn by trying.
- Client-side code must never directly decide or write XP, accepted status, streaks, or leaderboard totals.
- Award XP only after the server verifies the runner's accepted result and transactionally checks that this is the user's first accepted completion for that problem.
- Do not reward raw submission volume or time spent in the app.
- Make scoring visible and explainable in the interface.
- Keep the first version's ranking transparent: XP, unique problems solved, and completed big challenges are more meaningful than fabricated engagement metrics.
- Avoid awarding a large speed bonus. Fast typing is not the same as understanding.

### Competition UI

- Show rank, display name, avatar, XP, problems solved, and big challenges solved.
- Highlight the signed-in user's row without making it visually aggressive.
- Provide All-time and This-week views if they can be computed correctly from the XP ledger. Do not show a weekly leaderboard that is merely a relabelled all-time score.
- Provide a personal progress card: current XP, next milestone, next rank gap if meaningful, and personal bests.
- Add friendly achievement badges for meaningful milestones (first accepted solution, first advanced solve, topic mastery, finishing a big challenge, consistent practice).
- Celebrate meaningful progress with brief, polished micro-animations. Keep sound off by default and respect `prefers-reduced-motion`.
- Do not show email addresses, auth IDs, or private account details on the leaderboard.
- Do not create fake users or fake leaderboard entries in production. If demo data is used in development, clearly label it as demo data.
- Avoid public failure shame, negative streak messaging, countdown pressure, manipulative infinite loops, or punishments for taking a break.

### Fairness and integrity

- Server-authoritative submissions and XP.
- Rate-limit compile/run and submit endpoints by user and, where available, IP.
- Add duplicate-submission protection and idempotency for XP awards.
- Keep hidden tests on the server and deny all browser roles access to them.
- Do not let users modify their own XP ledger or accepted status.
- Treat anonymous accounts as convenient starter identities, not proof of a student's real-world identity. Add abuse controls and clearly document that casual leaderboards can be reset/manipulated by users who create new guest accounts.

---

## 6. Learning area

The Learning tab should help a student understand a concept before returning to practice. It should be generated from the actual manual audit, not from a generic C tutorial copied from the internet.

### Topic-based structure

For each topic identified in the manuals, create a learning page/card with:

- Topic name and short overview.
- “By the end, you should be able to…” learning objectives.
- A plain-language explanation at the same level as the course.
- Syntax/structure reference where relevant.
- A short, runnable C example that uses only the constructs appropriate to that point in the course.
- A step-by-step walkthrough of the example.
- Common mistakes and compiler/runtime symptoms.
- A short knowledge check (small questions, trace/output tasks, or mini quiz).
- Links to relevant Playground problems, with difficulty labels.
- The exact manual and page references used to create the explanation.

### Adaptive learning

- Use performance evidence to suggest weak topics: incorrect submissions, repeated error categories, and low topic completion.
- Show a simple status such as `New`, `Learning`, `Needs practice`, or `Strong`.
- Offer a recommended next lesson or practice problem, but let the student choose.
- Do not label a student “bad” or “weak.” Use constructive wording such as “A little more practice here will help.”
- Avoid claiming mastery from one correct question. Use multiple signals and describe topic mastery as an estimate.

### Content quality

- Keep explanations concise enough to study, but detailed enough to understand.
- Use correct C syntax and format all code consistently.
- Do not introduce pointers, file handling, structures, recursion, dynamic memory, or any other topic unless it is present in the supplied curriculum or explicitly approved as optional enrichment.
- Keep terminology consistent with the manuals. If a manual uses a particular term, preserve it and explain it where useful.

---

## 7. Visual identity and design direction

The supplied logo is a white GHU Tech wordmark on a deep maroon background. The dominant sampled background color is approximately **`#9B1D25`**. Use it as the main brand anchor, not as a full-screen fill on every page.

### Suggested palette

Use these as starting design tokens and verify contrast for text, buttons, focus rings, and badges:

- Brand maroon: `#9B1D25`
- Deep maroon / hover: `#74151D`
- Warm paper background: `#F7F4EF`
- Card/surface: `#FFFFFF`
- Primary text / ink: `#211D1E`
- Secondary text: `#6C6665`
- Border: `#E7E0DB`
- Achievement gold: `#C99532`
- Success green: `#237A58`
- Information blue: `#376A91`
- Error: `#B33B45`
- Editor surface: `#191B20` with high-contrast syntax colors

Use semantic tokens (`--color-brand`, `--color-success`, etc.) rather than sprinkling raw hex codes across components.

### Visual direction

Aim for a distinctive **warm editorial learning studio meets professional coding workspace**:

- Warm off-white/paper surfaces, strong maroon accents, charcoal code workspace, and restrained gold achievement details.
- A clear, confident typographic hierarchy. Consider a modern readable sans-serif for interface text and a highly legible monospace for code.
- Generous whitespace where it helps focus, but enough information density to make the coding workspace efficient.
- Distinctive cards and progress visuals with subtle borders, purposeful spacing, and restrained shadows.
- Use gradients only if they are subtle and brand-relevant. Avoid the common purple/blue AI-SaaS gradient look.
- Make the first screen feel welcoming and motivating, not like an admin panel.
- The editor/console should feel like a real developer tool, not a decorative code screenshot.
- Use the supplied logo asset without stretching, recolouring, or distorting it. If the asset is not in the repository, ask the owner to place it in `public/brand/` and use a tasteful text lockup until it is available. Do not invent or redraw the institutional logo.
- Add the owner credit in the footer or About area: **“Built by Abdul Rafay”**. Keep it tasteful and visible; do not make it look like a third-party template credit.
- Product/institution identity may read `C-Sandbox · GHU Tech` where appropriate, without implying an official institutional endorsement beyond the supplied branding.

### Interaction and delight

- Smooth but fast hover/press states, clear loading states, and a small celebration for meaningful milestones.
- Progress rings/bars should represent real data and should not animate from fake values.
- Use microcopy that makes students feel capable: “Good start”, “You're getting closer”, “Concept unlocked”, “Nice work”.
- Use consistent visual treatment for difficulty, topic, accepted/failed states, streaks, and XP.
- Icons must be self-explanatory. Pair less familiar icons with a text label or tooltip. Never rely on an icon alone for a critical action.
- Respect keyboard navigation, visible focus, labels, contrast, reduced motion, and screen-reader semantics.
- Build empty, loading, offline, error, and first-use states deliberately.

### Design anti-patterns to avoid

- Generic dashboard templates with a huge greeting and random stat cards.
- Excessive gradients, glassmorphism, neon accents, or card-on-card nesting.
- Tiny gray text, low-contrast disabled-looking buttons, or icons with no meaning.
- Fake charts, fake activity, fake leaderboard rows, or meaningless counters.
- A desktop-first layout that becomes unusable on mobile.
- Confetti or animations on every click. Celebrate only real learning milestones.

---

## 8. Data model and backend responsibilities

Design a normalized, maintainable schema. Exact column choices may evolve, but cover these entities and responsibilities:

### `profiles`

- `id` (UUID; references `auth.users.id`).
- `display_name`.
- `avatar_seed` or equivalent deterministic avatar field.
- `created_at`, `updated_at`.
- Optional account-upgrade/profile metadata; never expose email if not needed.

### Curriculum content

- `manual_sources`: original filename, title, checksum, page count, revision metadata.
- `topics`: stable slug, display name, description, order, source references.
- `lessons`: topic ID, lesson content, objectives, examples, common mistakes, manual page references, version.
- `problems`: stable ID/slug, title, type, difficulty, topic/subtopic, prompt, constraints, input/output format, sample data, starter code, hints, editorial, estimated time, source manual/page references, publish status.
- `problem_test_cases`: problem ID, input, expected output, hidden/visible flag, points/order. This must be inaccessible to browser roles for hidden rows. Prefer access through the judge Edge Function only.
- `big_challenges`: or a `problems` subtype with a separate scoring rubric and milestone metadata. Ensure exactly three are published.

### User activity and progress

- `problem_progress`: user ID, problem ID, state, first solved timestamp, best/last result, attempt count, and earned XP. Use a unique constraint on `(user_id, problem_id)`.
- `submissions`: user ID, problem ID, submission status, safe result summary, created time, and optional code snapshot only if explicitly supported and access-controlled.
- `xp_ledger`: immutable server-written record of each XP event, source problem/challenge, amount, event time, season/week key. Enforce idempotency/uniqueness so a problem cannot award duplicate XP.
- `daily_activity` or derivable activity data for streaks. Define what counts as a practice day and use a consistent timezone policy.
- `topic_progress`: optional cached/derived topic status. Do not let a client write a claimed mastery score.

### AI credentials

- `ai_provider_credentials`: user ID, provider, encrypted key/ciphertext, nonce, auth tag if separate, key version, safe masked suffix, created/updated time. Do not return ciphertext to normal frontend queries.
- If chat history is stored, make it opt-in or clearly disclosed, isolate it per user, and provide delete controls.

### Database rules

- Enable RLS for every user-accessible table.
- Define explicit grants and policies, not just RLS policies. Restrict table access to the minimum roles and operations needed.
- Public leaderboard reads should use a safe view/RPC that exposes only display name, avatar, XP, rank-relevant counts, and public achievements.
- Users may update only permitted profile fields (for example their own display name).
- Clients must not directly write XP totals, accepted status, hidden tests, credentials, or server-generated outcomes.
- Hidden test rows and AI ciphertext should only be readable by trusted server-side functions.
- Add foreign keys, not-null constraints, check constraints, indexes, unique constraints, and useful timestamps.
- Store numeric scores in integer types; use server transactions for state transitions that affect ranking.
- Provide migrations, seed scripts, and an RLS test plan.

---

## 9. Suggested codebase organization

Adapt this to the actual scaffold, but keep features separated and discoverable. One reasonable structure:

```text
C-Sandbox/
├── public/
│   └── brand/
├── src/
│   ├── app/
│   │   ├── router/
│   │   └── providers/
│   ├── components/
│   │   ├── ui/
│   │   ├── layout/
│   │   └── feedback/
│   ├── features/
│   │   ├── onboarding/
│   │   ├── playground/
│   │   ├── problems/
│   │   ├── submissions/
│   │   ├── competition/
│   │   ├── learning/
│   │   ├── ai-assistant/
│   │   └── profile/
│   ├── lib/
│   │   ├── supabase/
│   │   ├── validation/
│   │   └── utils/
│   ├── styles/
│   └── types/
├── supabase/
│   ├── migrations/
│   ├── functions/
│   │   ├── execute-code/
│   │   ├── submit-solution/
│   │   ├── save-ai-credential/
│   │   ├── delete-ai-credential/
│   │   └── ai-chat/
│   └── seed.sql
├── data/
│   └── curriculum/
├── docs/
│   ├── architecture/
│   ├── curriculum/
│   └── lab-manuals/   # owner places PDFs here; do not commit originals by default
├── .env.example
├── CLAUDE.md
└── README.md
```

Do not create every folder just for appearance. Add folders when the feature or code exists.

---

## 10. Delivery milestones

Work in small, testable milestones. Do not generate the whole application in one unreviewed code dump.

### Milestone 0 — Repository and manual audit

- Inspect `git status`, current branch, existing files, package manager, remote, and recent commits.
- Confirm whether the repository is still empty.
- Inspect available manuals and logo assets.
- Produce the curriculum index and coverage matrix before writing the 100+ final questions.
- Write a concise technical plan and record important decisions.

### Milestone 1 — Foundation and visual system

- Scaffold frontend and shared types.
- Implement responsive navigation and brand tokens.
- Build the onboarding screen and profile/session lifecycle.
- Add Supabase client configuration, migrations, RLS, and profile persistence.
- Add a clear setup guide and `.env.example`.

### Milestone 2 — Playground and actual C execution

- Implement the problem library and problem detail view.
- Implement CodeMirror editor, custom stdin, Run, Submit, and result panel.
- Integrate the execution provider through server-side functions.
- Keep hidden tests inaccessible to the client.
- Add automated tests for the runner adapter and result mapping.

### Milestone 3 — Problem bank and progress

- Author and validate exactly 100 manual-aligned standard practice problems.
- Author and validate exactly 3 integrated big challenges.
- Add seed/import tooling and stable IDs.
- Persist attempts, progress, first-solve state, and XP events.
- Verify that repeat submissions cannot award duplicate XP.

### Milestone 4 — Competition

- Implement the safe leaderboard query/view.
- Implement all-time and weekly scores only if the time windows are correct.
- Add personal progress, milestones, and achievement feedback.
- Verify one user's data cannot be modified/read through another user's identity.

### Milestone 5 — Learning

- Build topic pages and lesson content from the curriculum audit.
- Link lessons to relevant problems.
- Add small checks for understanding and a topic progress summary.
- Add performance-informed recommendations.

### Milestone 6 — AI assistant (BYOK)

- Implement provider selection and current official API integrations.
- Implement key validation, server-side encryption, ciphertext storage, and deletion.
- Implement safe AI chat modes and useful context selection.
- Test that no plaintext key appears in browser storage, client responses, logs, or source control.

### Milestone 7 — Quality, polish, and release readiness

- Test desktop, tablet, and mobile breakpoints.
- Test keyboard-only and reduced-motion behaviour.
- Test empty, loading, offline, error, and success states.
- Run lint, typecheck, unit tests, database/RLS tests, and production build.
- Fix issues rather than hiding or suppressing them.
- Finish README setup/deployment instructions and document required external services/secrets.

Do not mark a milestone complete just because a page renders. It is complete only when its user flow works and the relevant checks pass.

---

## 11. Quality and acceptance checklist

### Onboarding and persistence

- [ ] First-time user sees “What should I call you?” before the main app.
- [ ] A valid name creates a profile linked to an authenticated Supabase user.
- [ ] Refreshing the page restores the same profile and progress.
- [ ] A returning user is not asked for their name again.
- [ ] Name changes update the user's own profile only.
- [ ] Anonymous-account recovery limitations are disclosed and an upgrade path is documented.

### Playground and question bank

- [ ] Exactly 100 standard problems exist, with IDs `C001`–`C100`.
- [ ] Exactly 3 big challenges exist, with IDs `B001`–`B003`.
- [ ] The coverage matrix shows where every manual topic is assessed and taught.
- [ ] Each problem has clear examples, constraints, tests, hints, solution explanation, difficulty, and source references.
- [ ] Run works with custom stdin and visible samples.
- [ ] Submit works with server-side hidden tests.
- [ ] Hidden test inputs/outputs are not present in browser network responses or client bundles.
- [ ] Compiler errors and failed test results are understandable.
- [ ] Provider outage does not produce fake success.

### Progress and competition

- [ ] Attempts and accepted completion are saved against the right user.
- [ ] XP can only be awarded by trusted server logic.
- [ ] A solved problem cannot award XP again through retries or duplicate requests.
- [ ] Leaderboard exposes no private profile or credential data.
- [ ] The current user's row and personal stats are correct.
- [ ] Weekly scores use a real weekly window and correct timezone boundaries.
- [ ] No fake production users or fake statistics exist.

### Learning

- [ ] Every topic from the manual audit has a corresponding lesson or documented reason why a lesson is not appropriate.
- [ ] Lessons cite the correct manual and page range.
- [ ] Examples compile under the configured C compiler/standard.
- [ ] Lesson-to-practice links lead to relevant problems.
- [ ] Weak-topic suggestions are based on actual attempts/progress.

### AI and security

- [ ] API key entry is provider-specific and validated before saving.
- [ ] Database contains only encrypted key material.
- [ ] The browser never receives the stored plaintext key or ciphertext.
- [ ] The key is decrypted only in a trusted server-side function.
- [ ] A user cannot access or use another user's key.
- [ ] Delete/revoke works.
- [ ] Keys never appear in logs, URLs, telemetry, localStorage, or committed files.
- [ ] AI prompts never contain hidden tests or other users' information.

### Design and engineering quality

- [ ] The visual system reflects the supplied maroon/white GHU Tech brand without looking like a generic template.
- [ ] The supplied logo is used without distortion when available.
- [ ] “Built by Abdul Rafay” credit is visible in an appropriate footer/About location.
- [ ] Primary icons have clear meaning and accessible labels.
- [ ] Layout works on desktop and mobile.
- [ ] Loading, empty, offline, error, and success states are designed.
- [ ] Lint, typecheck, tests, and production build pass.
- [ ] `.env.example` contains names/placeholders only; no real keys.
- [ ] Setup, local development, database migrations, runner configuration, and deployment are documented.

---

## 12. Git, commit authorship, and pushing — important

The owner explicitly wants commits to be attributable to **Abdul Rafay**, not Claude, and wants development history to be trackable.

Before making a commit or push:

1. Run `git status --short --branch`, `git remote -v`, `git branch --show-current`, and inspect recent `git log`.
2. Inspect the repository-local identity with `git config user.name` and `git config user.email`. Also check whether the configured email is one the owner has associated with their GitHub account, without printing secrets.
3. If the local Git identity is missing or not the owner's verified identity, stop before committing and ask the owner to configure the correct name/email. Do not invent an email, impersonate an account, or silently change global Git config. Do not use Claude's name/email.
4. Do not add a `Co-authored-by: Claude` trailer. Do not claim Claude is the author. Commits should use the owner's configured identity only when that identity is confirmed.
5. Inspect GitHub CLI authentication with `gh auth status` if `gh` is available. Never print, copy, or expose authentication tokens.
6. Use small, logical commits with conventional-style messages, for example:
   - `chore: scaffold React and Supabase foundation`
   - `feat: add first-visit profile onboarding`
   - `feat: build C problem workspace and runner adapter`
   - `feat: add curriculum lessons and topic progress`
   - `feat: add leaderboard and XP ledger`
   - `feat: add encrypted BYOK AI assistant`
   - `test: cover submission scoring and RLS policies`
7. Prefer a feature branch such as `feat/c-sandbox-foundation` or another clearly named branch. Do not rewrite existing history.
8. Never use `git push --force` or `--force-with-lease` unless the owner explicitly requests a history rewrite and its consequences are explained.
9. Before pushing, show the owner the current branch, commit summary, and remote destination. Push to the owner's repository only after Git identity and authentication are verified.
10. Keep a meaningful, incremental history. Do not make one giant commit containing the entire project if it can be separated into coherent milestones.
11. Do not commit `.env`, provider API keys, service-role keys, Judge0 tokens, encryption keys, local PDF manuals, build output, or dependency secrets. Verify `.gitignore` before the first commit.
12. After each milestone, report the commit hash(es), branch, checks run, and whether the push succeeded. Never say it was pushed if it was not.

The GitHub repository URL is supplied by the owner, but that does not grant permission to overwrite branches, change repository settings, or perform destructive operations.

---

## 13. Required documentation in the project

Keep these documents current:

- `README.md` — product overview, features, stack, prerequisites, local setup, scripts, environment variables, Supabase setup, runner setup, AI key setup, migrations, seed data, deployment, and troubleshooting.
- `docs/curriculum/manual-index.md` — manual-by-manual topic/page index.
- `docs/curriculum/coverage-matrix.md` — topic-to-problem/lesson coverage and gap report.
- `docs/architecture/decisions.md` — significant technical decisions and reasons.
- `docs/architecture/security.md` — auth, RLS, code-runner isolation, AI credential encryption, abuse controls, and data retention.
- `.env.example` — variable names and safe placeholders only.

---

## 14. Claude Code working rules

- Start by reading this entire file and inspecting the actual repository. Do not assume a preselected stack exists.
- Check current official documentation before integrating Supabase, Judge0, the selected AI providers, or any dependency with changing APIs. Prefer official docs over old blog posts.
- Do not make up source-manual topics, question content, compiler settings, provider capabilities, API response shapes, or external-service success.
- Work in vertical slices: a user should be able to complete a real flow after each milestone.
- Keep TypeScript strict. Avoid `any` unless there is a documented reason and a narrow boundary.
- Validate all untrusted client input on the server as well as the client.
- Use meaningful loading and error states. Do not swallow errors or log credentials.
- Add tests for scoring idempotency, hidden-test access, ownership/RLS, AI-key handling, and runner result mapping.
- Do not disable lint rules or TypeScript checks just to make the build green.
- Do not delete or rewrite owner changes. Check `git diff` before touching existing files.
- If an essential external credential is missing, implement the integration boundary and configuration instructions, then clearly report what cannot be end-to-end tested. Never invent credentials or fake production behaviour.
- Keep the owner's requested scope intact: 100 practice problems, 3 big challenges, Playground, Competition, Learning, name-first onboarding, saved progress, BYOK AI assistant, custom GHU Tech-inspired design, and owner credit.

---

## 15. Useful official references

Check these again at implementation time because service APIs and product documentation can change.

- Repository: https://github.com/AbduLRafaY87/C-Sandbox
- Judge0 CE API documentation: https://ce.judge0.com/docs
- Judge0 project and architecture: https://github.com/judge0/judge0
- Supabase anonymous sign-ins: https://supabase.com/docs/guides/auth/auth-anonymous
- Supabase Row Level Security: https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase securing data: https://supabase.com/docs/guides/database/secure-data
- Supabase Vault: https://supabase.com/docs/guides/database/vault
- Supabase API key safety: https://supabase.com/docs/guides/getting-started/api-keys
- CodeMirror: https://codemirror.net/
- CodeMirror guide: https://codemirror.net/docs/guide/
- Monaco documentation (review its mobile limitations before choosing it): https://microsoft.github.io/monaco-editor/

