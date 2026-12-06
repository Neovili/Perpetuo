# Perpetuo MVP Implementation Plan

**Goal:** A five-screen deliberation web app with invitation codes, saved answers, approved-only texts, an agent-ready text log and JSON/CSV export, with no AI.

**Architecture:** npm workspaces with `server/` (Fastify + better-sqlite3, also serves the built front end) and `web/` (React + Vite). All participant text lives in `content/texts.en.json`, which both sides import. Admin work is done by CLI scripts in `scripts/`, run with tsx.

**Tech Stack:** Node 22, TypeScript (strict), Fastify 5, @fastify/cookie, @fastify/rate-limit, @fastify/static, better-sqlite3, React 19, Vite 8, vitest 5, Playwright 1.65, tsx.

**Spec:** `docs/mvp/2026-11-29-perpetuo-mvp-design.md` (design) and `docs/spec.md` (screen text, created in Task 2).

## Global Constraints

- Screen text is copied verbatim from the spec. Wording changes need Milena's agreement. Keep `[TO FILL: …]` and `[TO VERIFY …]` markers visible as written. The one exception is screen 4's `[TO VERIFY]` note: it is a note to Milena, not participant text, so it stays out of the UI.
- Consent list on screen 1 gets one extra bullet, verbatim: "We record which screens you open and whether you use the simpler version of the briefing."
- Footer on every screen, verbatim: "Perpetuo pilot by NEOVILI. Open source. A person approves every text written by the AI."
- AI/approved text label, verbatim: "Written by AI, approved by the facilitator" (shown only when `authorType === "agent"`).
- Progress reads "{n} of 5".
- No IP address, name or email is ever written to the database or logs. Fastify runs with `disableRequestLogging: true`, and the logger never prints `req.ip`.
- No external network resources in the web app: no CDNs, web fonts or analytics. Use system fonts.
- All timestamps are ISO 8601 UTC strings (`new Date().toISOString()`).
- Free text is capped at 5000 characters. Longer gives 400 `text_too_long`.
- Code alphabet `23456789ABCDEFGHJKMNPQRSTUVWXYZ`, 8 characters, displayed `XXXX-XXXX`, generated with `crypto.randomInt`.
- Env: `PORT` (default 3000), `DB_PATH` (default `./data/perpetuo.db`), `COOKIE_SECRET` (required, at least 32 characters, or the process exits with a message), `STATIC_DIR` (default `web/dist`).
- Commit messages are short `feat:` / `fix:` / `docs:` / `test:` / `chore:` lines with no attribution trailer.
- Licence AGPL-3.0. Each package.json has `"license": "AGPL-3.0-only"`.

## Review Focus

1. Code typed in lower case, with spaces or without the hyphen (`abcd efgh`, `ABCDEFGH`) is accepted (Task 3 test `normalizes typed code`).
2. Double-click on "Send my answers", or a second tab that saves after sending, is refused with 409, and the client moves to screen 5 instead of showing an error (Task 4 test `second submit is 409`, Task 8 e2e `double click on send`).
3. Reloading the page in the middle resumes on the last screen with the saved answers (Task 3 test `state returns saved answers and lastScreen`, Task 7 e2e `reload resumes`).
4. A forged or tampered cookie, or one for a code that's no longer in the database, gets 401 and sends the user back to screen 1 (Task 3 test `tampered cookie is 401`).
5. A summary that exists but isn't approved never appears, even when it's newer than the approved one (Task 5 test `pending newer summary is not served`).

---

### Task 1: Workspace scaffold and database schema

**Files:**

- Create: `package.json` (workspaces `server`, `web`; scripts `test`, `build`, `dev`, `e2e`), `tsconfig.base.json`, `server/package.json`, `server/tsconfig.json`, `server/vitest.config.ts`
- Create: `server/src/db.ts`
- Modify: `.gitignore` (append `node_modules/`, `web/dist/`, `server/dist/`, `data/`, `*.db`, `*.db-*`, `test-results/`, `playwright-report/`, `codes-*.csv`, `export/`)
- Test: `server/test/db.test.ts`

**Interfaces:**

- Produces: `openDb(file: string): Database.Database`. It opens the file (`":memory:"` allowed), sets `journal_mode=WAL` and `foreign_keys=ON`, and creates the tables if missing. Types: `CodeRow`, `TextRow`, `TextKind = "simpler_briefing" | "group_summary"`, `TextStatus = "pending" | "approved" | "edited" | "rejected"`, `AuthorType = "human" | "agent"`.

Schema (exact columns):

```sql
CREATE TABLE IF NOT EXISTS codes (
  code TEXT PRIMARY KEY, is_tester INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL,
  consented_at TEXT, submitted_at TEXT, summary_answered_at TEXT, summary_text_id INTEGER REFERENCES texts(id));
CREATE TABLE IF NOT EXISTS answers (
  code TEXT NOT NULL REFERENCES codes(code), question_id TEXT NOT NULL, choice TEXT, text TEXT,
  updated_at TEXT NOT NULL, PRIMARY KEY (code, question_id));
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY, code TEXT NOT NULL REFERENCES codes(code),
  type TEXT NOT NULL CHECK (type IN ('screen_view','simpler_click')), screen INTEGER, at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS texts (
  id INTEGER PRIMARY KEY, kind TEXT NOT NULL CHECK (kind IN ('simpler_briefing','group_summary')),
  author_type TEXT NOT NULL CHECK (author_type IN ('human','agent')), author TEXT,
  model_name TEXT, model_version TEXT, prompt TEXT, output TEXT NOT NULL, final_text TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','edited','rejected')),
  approver TEXT, decided_at TEXT, created_at TEXT NOT NULL, meta TEXT);
```

- [ ] **Step 1: Write the failing test** `opens schema`: `openDb(":memory:")` lists the tables `codes, answers, events, texts`. `rejects bad status`: inserting a `texts` row with status `"maybe"` throws.
- [ ] **Step 2: Run** `npm test -w server`. Expected: FAIL, module not found.
- [ ] **Step 3: Install deps and implement `openDb`.** Server deps: `fastify @fastify/cookie @fastify/rate-limit @fastify/static better-sqlite3`. Dev deps: `typescript vitest @types/better-sqlite3 @types/node tsx`. ESM (`"type": "module"`).
- [ ] **Step 4: Run** `npm test -w server`. Expected: 2 passed.
- [ ] **Step 5: Commit** `chore: workspace and database schema`

### Task 2: Content file and repo spec

**Files:**

- Create: `content/texts.en.json`, `content/questions.ts`, `docs/spec.md`, `content/simpler-briefing.en.md`
- Test: `server/test/content.test.ts`

**Interfaces:**

- Produces: `content/questions.ts` exports:
  - `QUESTIONS: Record<QuestionId, { screen: 2|3|4|5; kind: "choice" | "text" | "choice_why"; options?: readonly string[] }>`
  - `type QuestionId`
  - `isLockedAfterSubmit(id: QuestionId): boolean` (true for every screen 2–4 question)

Question and option ids (exact):

| id                 | screen | kind       | options                                                   |
| ------------------ | ------ | ---------- | --------------------------------------------------------- |
| knowledge          | 2      | choice     | nothing, a_little, quite_a_lot                            |
| feel_a, feel_b     | 3      | choice     | positive, mixed, negative, unsure                         |
| A1, A2, B1, B2, C1 | 4      | text       | —                                                        |
| A3                 | 4      | choice_why | companies, municipalities, buyers, mix, unsure            |
| B3                 | 4      | choice_why | everyone, buyers_recyclers, recyclers_authorities, unsure |
| summary_reflects   | 5      | choice_why | yes, partly, no                                           |

- `texts.en.json` holds every visible string: titles, paragraphs, bullets, field labels, button labels, the briefing points with their source tags, the scenarios, the question labels, the option labels keyed by the option ids above, "Why?", "What is missing?", the screen 5 placeholder and closing text, the footer, the AI label, "Back", the progress template, and error messages (`invalid_code`: "This invitation code is not valid. Please check it and try again.", `consent_required`: "Please tick the box to agree before you start.", `network`: "Your answers could not be saved. Please check your connection and try again.").
- `docs/spec.md` is `~/Documents/Obsidian/Attachments/Perpetuo_MVP_Screens_v0.1.md` copied verbatim, plus a section `## 11. Decisions (Milena, 26 November 2026)` that lists the 7 answers and the 3 extra requirements as given in the design doc. The consent bullet is added to section 3.
- `simpler-briefing.en.md` is the draft of the simpler briefing: the same four points, no new facts, short sentences, one numbered line group per point.

- [ ] **Step 1: Write the failing test** `content covers questions`: every `QuestionId` has a label in `texts.en.json`, every option id has an option label, and `texts.en.json` contains the consent sentence and the footer string verbatim.
- [ ] **Step 2: Run** `npm test -w server`. Expected: FAIL.
- [ ] **Step 3: Write the content files and `questions.ts`.**
- [ ] **Step 4: Run** `npm test -w server`. Expected: PASS.
- [ ] **Step 5: Commit** `docs: spec with decisions, content file, simpler briefing draft`

### Task 3: Codes, sessions and state

**Files:**

- Create: `server/src/codes.ts`, `server/src/store.ts`, `server/src/app.ts`, `server/src/index.ts`, `scripts/gen-codes.ts`
- Test: `server/test/codes.test.ts`, `server/test/session.test.ts`

**Interfaces:**

- Produces in `codes.ts`: `generateCode(): string` (8 chars, no hyphen), `formatCode(c: string): string` (`XXXX-XXXX`), `normalizeCode(input: string): string` (upper case, strips everything not in the alphabet's character class `[A-Z0-9]`).
- Produces in `store.ts`: `insertCodes(db, codes: string[], isTester: boolean, now: string): void`, `findCode(db, code): CodeRow | undefined`, `recordConsent(db, code, now): void` (only sets it if null), `getAnswers(db, code): Answers`, `lastScreen(db, code): 1|2|3|4|5` (highest `screen_view`, or 5 if submitted, or 1).
- `type Answers = Partial<Record<QuestionId, { choice?: string | null; text?: string | null }>>`
- Produces in `app.ts`: `buildApp(opts: { db: Database.Database; cookieSecret: string; staticDir?: string; now?: () => string }): FastifyInstance`, plus a `requireCode` preHandler that reads the signed cookie `perpetuo_code`, checks it against `codes`, and sets `req.code`.
- Routes:
  - `POST /api/session {code: string, consent: boolean}` → 200 `State` | 400 `{error:"consent_required"}` | 401 `{error:"invalid_code"}` | 429. Rate limit is 10 per minute per client, in memory. The cookie is `httpOnly, sameSite:"strict", secure in production, path:"/", maxAge: 120 days, signed`.
  - `GET /api/state` → `State = { submitted: boolean; summaryAnswered: boolean; lastScreen: 1|2|3|4|5; answers: Answers; simplerAvailable: boolean }` | 401. Set `simplerAvailable` to `false` until Task 5.
  - `POST /api/logout` → 204, clears the cookie.
- `scripts/gen-codes.ts --count 60 --testers 3 --out <path>` inserts the unique codes (the first `testers` are flagged) and writes CSV `code,is_tester` with formatted codes. It refuses to overwrite an existing file.

- [ ] **Step 1: Write failing tests.**
  - `codes.test.ts`:
    - `generateCode` matches `/^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{8}$/` over 1000 runs
    - `formatCode("ABCDEFGH") === "ABCD-EFGH"`
    - `normalizes typed code`: `normalizeCode(" abcd-efgh ") === "ABCDEFGH"`
  - `session.test.ts`, using `app.inject`:
    - unknown code → 401
    - `consent:false` → 400
    - valid → 200 with a `set-cookie` holding `perpetuo_code`, and `consented_at` is set
    - lower-case code with a space is accepted
    - `state returns saved answers and lastScreen` (insert an answer and a `screen_view` for screen 3 → `lastScreen === 3`)
    - `tampered cookie is 401`
    - cookie for a deleted code → 401
    - 11th bad attempt within a minute → 429
- [ ] **Step 2: Run** `npm test -w server`. Expected: FAIL.
- [ ] **Step 3: Implement** `codes.ts`, `store.ts`, `app.ts` and `index.ts` (reads the env per Global Constraints, `openDb`, `buildApp`, `listen`), and the gen-codes script.
- [ ] **Step 4: Run** `npm test -w server`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: invitation codes and sessions`

### Task 4: Answers, submit and events

**Files:**

- Modify: `server/src/store.ts`, `server/src/app.ts`
- Create: `server/src/validate.ts`
- Test: `server/test/answers.test.ts`

**Interfaces:**

- Produces: `validateAnswers(input: unknown, allowedScreens: number[]): Answers` (throws `HttpError(400, "invalid_answers" | "text_too_long")`); `saveAnswers(db, code, answers, now)` (upsert; a `null` value clears the field); `markSubmitted(db, code, now)`; `logEvent(db, code, type, screen, now)`.
- Routes:
  - `PUT /api/answers {answers: Answers}` → 204. 409 `{error:"locked"}` if submitted. Allowed screens are 2–4; `summary_reflects` is refused here.
  - `POST /api/submit {answers: Answers}` → saves, then sets `submitted_at` in one transaction → 204. 409 `{error:"already_submitted"}` if already sent.
  - `POST /api/events {type:"screen_view", screen: 1..5}` → 204. `simpler_click` is refused here (it's logged in Task 5).

- [ ] **Step 1: Write failing tests:**
  - saves and reads back `A3 {choice:"mix", text:"because"}`
  - unknown question id → 400
  - choice not in options → 400
  - `C1` text of 5001 chars → 400 `text_too_long`
  - `second submit is 409`
  - `PUT` after submit → 409 and the answer is unchanged
  - `screen_view` is stored with code and screen
  - event with screen 6 → 400
- [ ] **Step 2: Run** `npm test -w server`. Expected: FAIL.
- [ ] **Step 3: Implement** the code above.
- [ ] **Step 4: Run** `npm test -w server`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: save answers, submit, screen events`

### Task 5: Approved texts, simpler briefing, summary and feedback

**Files:**

- Create: `server/src/texts.ts`, `scripts/texts.ts`
- Modify: `server/src/app.ts`
- Test: `server/test/texts.test.ts`

**Interfaces:**

- Produces in `texts.ts`:
  - `addText(db, t: { kind: TextKind; authorType: AuthorType; author?: string; modelName?: string; modelVersion?: string; prompt?: string; output: string; meta?: object }, now): number`
  - `decideText(db, id: number, d: { status: "approved" | "edited" | "rejected"; approver: string; finalText?: string }, now): void` (`edited` requires `finalText`)
  - `getApprovedText(db, kind): { id: number; text: string; authorType: AuthorType } | undefined`. It returns the newest record by `created_at` among status `approved|edited`, with text `final_text ?? output`.
- Routes:
  - `GET /api/briefing/simpler` → 200 `{text, authorType}` and logs a `simpler_click` | 404 `{error:"none"}`.
  - `GET /api/summary` → 200 `{summary: {id, text, authorType} | null}`, or 403 `{error:"not_submitted"}` before sending.
  - `POST /api/summary-feedback {choice: "yes"|"partly"|"no", text?: string}` → 204. It stores `summary_reflects`, `summary_answered_at` and `summary_text_id`. 409 `already_answered` if sent twice, 409 `no_summary` if there's no approved summary, 403 if not sent.
  - `State.simplerAvailable` is now set from `getApprovedText(db,"simpler_briefing")`.
- `scripts/texts.ts` subcommands: `add --kind --author-type --author --file`; `decide --id --status --approver [--final-file]`; `list`.

- [ ] **Step 1: Write failing tests:**
  - pending text → `getApprovedText` undefined, `/api/briefing/simpler` 404
  - approved → 200, and one `simpler_click` event is stored
  - edited → serves `final_text`
  - rejected → not served
  - `pending newer summary is not served` (approved at t1, pending at t2 → serves t1)
  - feedback before sending → 403
  - feedback without a summary → 409 `no_summary`
  - feedback twice → 409 `already_answered`
  - `decideText(..., "edited")` without `finalText` throws
- [ ] **Step 2: Run** `npm test -w server`. Expected: FAIL.
- [ ] **Step 3: Implement** the code above.
- [ ] **Step 4: Run** `npm test -w server`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: approved-only texts, summary feedback, text admin script`

### Task 6: Export

**Files:**

- Create: `server/src/export.ts`, `scripts/export.ts`
- Test: `server/test/export.test.ts`

**Interfaces:**

- Produces:
  - `exportData(db, opts: { excludeTesters: boolean }): { exportedAt: string; codes: CodeRow[]; answers: WideRow[]; events: EventRow[]; texts: TextRow[] }`
  - `toCsv(rows: Record<string, unknown>[], columns: string[]): string` (RFC 4180 quoting; newlines in text kept inside quotes)
- Wide answer columns (exact order): `code,is_tester,consented_at,submitted_at,knowledge,feel_a,feel_b,A1,A2,A3,A3_why,B1,B2,B3,B3_why,C1,summary_reflects,summary_missing,summary_text_id`. One row per code that has consented.
- `scripts/export.ts --format json|csv --out <dir> [--exclude-testers]` writes `export.json` or `answers.csv`, `events.csv`, `texts.csv`.

- [ ] **Step 1: Write failing tests:**
  - wide row maps `A3.text` to `A3_why`
  - `excludeTesters` drops tester codes from all four collections
  - `toCsv` quotes a value containing a comma, a quote and a newline correctly
- [ ] **Step 2: Run** `npm test -w server`. Expected: FAIL.
- [ ] **Step 3: Implement** the code above.
- [ ] **Step 4: Run** `npm test -w server`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: JSON and CSV export`

### Task 7: Web shell, screens 1–2, static serving, e2e harness

**Files:**

- Create: `web/package.json`, `web/vite.config.ts` (dev proxy `/api` → `http://localhost:3000`), `web/index.html`, `web/src/main.tsx`, `web/src/App.tsx`, `web/src/api.ts`, `web/src/text.ts`, `web/src/components/Layout.tsx`, `web/src/screens/Welcome.tsx`, `web/src/screens/Briefing.tsx`, `web/src/styles.css`
- Create: `playwright.config.ts` (webServer: build + `node --import tsx server/src/index.ts` on a temp `DB_PATH`, with a test `COOKIE_SECRET`), `e2e/seed.ts` (inserts known codes `TEST2345`, `TEST6789`, and optionally an approved simpler briefing), `e2e/journey.spec.ts`
- Modify: `server/src/app.ts` (serve `staticDir` with `@fastify/static`, SPA fallback to `index.html` for non-`/api` GETs)

**Interfaces:**

- Consumes: the routes from Tasks 3–5 and the `State` shape.
- Produces:
  - `api.ts`: `login(code, consent)`, `getState()`, `saveAnswers(a)`, `submit(a)`, `logScreen(n)`, `getSimpler()`, `getSummary()`, `sendFeedback(choice, text?)`, each returning typed results or throwing `ApiError {status, error}`
  - `Layout({ step: 1|2|3|4|5; onBack?: () => void; children })`, which renders the progress "{n} of 5", Back (hidden on step 1 and after sending) and the footer
  - `App` holds `screen` and `answers` state, and calls `logScreen` whenever the screen changes

- [ ] **Step 1: Write failing e2e tests:**
  - `screen 1 requires consent`: Start with the box unticked shows the consent error
  - `wrong code shows error`
  - `login reaches briefing`: shows "Where your clothes go today" and "2 of 5"
  - `simpler words`: with a seeded approved briefing, the click shows the text and no AI label (author is human); without one, the button is absent
  - `reload resumes`: choose "A little", Continue, reload → the app calls `getState` with the existing cookie and opens screen 3 without asking for the code again; Back then shows "A little" still selected
- [ ] **Step 2: Run** `npx playwright test`. Expected: FAIL.
- [ ] **Step 3: Implement** the screens from `texts.en.json`. On a 401 from any call the app returns to screen 1. Footer on every screen.
- [ ] **Step 4: Run** `npx playwright test` and `npm test -w server`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: web shell, welcome and briefing screens`

### Task 8: Screens 3–5

**Files:**

- Create: `web/src/screens/Futures.tsx`, `web/src/screens/Questions.tsx`, `web/src/screens/Summary.tsx`, `web/src/components/Choice.tsx` (radio group: fieldset + legend), `web/src/components/TextAnswer.tsx` (labelled textarea, `maxLength=5000`)
- Modify: `web/src/App.tsx`, `e2e/journey.spec.ts`, `e2e/seed.ts` (option to add an approved summary)

**Interfaces:**

- Consumes: `api.ts`, `Layout`, `QUESTIONS` from `content/questions.ts`.

- [ ] **Step 1: Write failing e2e tests:**
  - `full journey`: screens 1→5, filling A3 = "A mix" with "Why?" text, ends on the placeholder text "Thank you. The group summary will appear here…"
  - `skip everything`: send with all of screen 4 empty works
  - `double click on send` ends on screen 5 with no error shown
  - `return visit`: a new browser context logs in with the same code and lands on screen 5 with no Back button
  - `summary feedback once`: with a seeded approved agent summary, the label "Written by AI, approved by the facilitator" is visible; answer "Partly" with text → the thank-you replaces the question; on reload, the question is not shown again
- [ ] **Step 2: Run** `npx playwright test`. Expected: FAIL.
- [ ] **Step 3: Implement** the screens. Next saves via `saveAnswers` before moving on. "Send my answers" calls `submit`, and treats 409 `already_submitted` as success.
- [ ] **Step 4: Run** `npx playwright test` and `npm test -w server`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: futures, questions and summary screens`

### Task 9: Accessibility pass, Dockerfile, README section

**Files:**

- Create: `Dockerfile` (multi-stage on node:22-slim; build web + server; run as non-root; `VOLUME /data`; `DB_PATH=/data/perpetuo.db`), `.dockerignore`, `docs/RUNNING.md` (dev, tests, gen-codes, texts, export, Docker)
- Modify: `e2e/journey.spec.ts` (add `@axe-core/playwright` check on each screen), `README.md` (MVP note and agent log, as Milena asked on 29 Nov).

- [ ] **Step 1: Write a failing e2e test** `no serious axe violations` on screens 1–5.
- [ ] **Step 2: Run** `npx playwright test`. Expected: FAIL or PASS. Fix any serious or critical violations.
- [ ] **Step 3: Write the Dockerfile and RUNNING.md.** If Docker is running, verify with `docker build -t perpetuo .` and `docker run -e COOKIE_SECRET=… -p 3000:3000 perpetuo`, which should serve `/`. If Docker isn't running, say so in the report.
- [ ] **Step 4: Run the full suite:** `npm test -w server && npx playwright test`. Expected: all pass.
- [ ] **Step 5: Commit** `chore: accessibility checks, Dockerfile, run docs`
