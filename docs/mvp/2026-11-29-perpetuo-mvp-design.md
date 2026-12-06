# Perpetuo MVP: design

Date: 29 November 2026. Status: approved (29 Nov). Source spec: `docs/spec.md` (Perpetuo_MVP_Screens_v0.1 by NEOVILI, plus the decisions Milena gave on 26 Nov 2026).

## Intent

This is the first running version of Perpetuo: a five-screen web app that takes a participant through a short deliberation on one question ("Should the clothes we give away be sorted and recycled by machines in Switzerland, and under which conditions?"). There is no AI yet. Three testers use it by mid-December 2026. The facilitator agent is added in January 2027, a pilot with about 50 participants runs in March 2027, and NEOVILI applies to the EPFL C4DT partnership in April 2027 with this as a proof of concept that has run.

So the build has to (1) work for the testers in December and (2) take the agent in January without any schema change.

## Goals

- The five screens, with the exact text, fields and buttons from the spec. All text lives in one file (`content/texts.en.json`) so it can be translated.
- Access by invitation code only. No names, no emails, no IP addresses stored.
- Answers save when the participant moves to the next screen. "Back" allows edits. Answers become final on "Send my answers".
- The same code reopens the app after sending, and goes straight to screen 5 for the summary. "Does this summary reflect your view?" can be answered once.
- Participants see a text written by AI or a human (the simpler briefing, group summaries) only when its record is approved.
- A text/log table with the spec's fields (time, model name and version, prompt, output, approval decision, approver) plus a status (pending, approved, edited, rejected) and a decision time.
- Logging of screen views and "Say this in simpler words" clicks (code + time).
- 60 random codes without confusable characters. Tester codes are flagged and stay out of results.
- Export of answers and log as JSON and CSV.

## Non-goals (for this version)

- The facilitator agent, or any call to a model.
- A web admin interface. Admin work is done with command-line scripts.
- Translation, the legal check of the consent text, the Swiss host for the pilot, the St Margrethen check.
- Filling the [TO FILL] items. They stay visible as written until Milena supplies them.

## Anti-goals (failure even if it works)

- Anything that links a code to a person: no IP logs in the database, no third-party analytics, fonts or CDNs, no emails.
- A participant seeing a text that isn't approved.
- A structure the agent can't plug into without migrations.
- Changing the spec wording without Milena's agreement. Text changes go through her (tracked changes in Word).

## Constraints

- Stack approved by Milena (26 Nov): React + TypeScript front end, TypeScript back end, SQLite.
- Licence AGPL-3.0 (repo). Copyright NEOVILI.
- Testers: on the Neovili Decidim server (Hetzner, Germany), test data only. Pilot: a Swiss provider (proposal pending).
- Deadline: tester link around 11–14 Dec 2026.

## Approaches considered

1. **React SPA (Vite) + Fastify API + SQLite, one Node process (chosen).** The API serves the built front end too, so it deploys as one container with one database file.
2. **Next.js full stack.** One framework for both sides, but heavier and less clear for a separate agent service later. It also isn't what was proposed and approved.
3. **Python back end (as in the README).** The README lists Python for the long-term back end, but Milena approved TypeScript for the MVP.

## Design

### Repository layout

```
web/            React + Vite + TypeScript, the five screens
server/         Fastify + TypeScript, API + static files, better-sqlite3
content/        texts.en.json (all screen text), simpler-briefing.en.md (approved 29 Nov)
scripts/        gen-codes, approve-text, export (run with tsx)
docs/spec.md    the screen spec + the 7 decisions
```

npm workspaces at the root. Node 22.

### Data model (SQLite)

- `codes(code PK, is_tester, created_at, consented_at, submitted_at, summary_answered_at)`
- `answers(code, question_id, choice, text, updated_at)`, primary key `(code, question_id)`. Question ids: `knowledge`, `feel_a`, `feel_b`, `A1`, `A2`, `A3`, `B1`, `B2`, `B3`, `C1`, `summary_reflects`. `choice` holds the option id, `text` the free text (the A3/B3 "Why?", the "What is missing?").
- `events(id, code, type, screen, at)`. Type is `screen_view` or `simpler_click`.
- `texts(id, kind, author_type, author, model_name, model_version, prompt, output, final_text, status, approver, decided_at, created_at, meta)`. Kind is `simpler_briefing` or `group_summary`. `author_type` is `human` or `agent`. Status is `pending`, `approved`, `edited` or `rejected`. Participants get the newest record of a kind whose status is `approved` or `edited`, and see `final_text` if edited, otherwise `output`. This is the agent log: one row per agent call (or per human-written text).

Answer choices are stored as option ids (`companies`, `municipalities`, …), not display text, so translation doesn't break the analysis.

### Access and sessions

- Screen 1: code + consent checkbox → `POST /api/session`. The server normalises the code (upper case, strips spaces and hyphens), checks it, records `consented_at` the first time, and sets an httpOnly, SameSite=Strict signed session cookie holding the code. The cookie secret comes from an env variable.
- Wrong codes get a generic error. Attempts are rate-limited in memory (IPs never written to disk).
- Code format: 8 characters from `23456789ABCDEFGHJKMNPQRSTUVWXYZ` (no 0, O, 1, I, L), shown as `XXXX-XXXX`, made with a crypto RNG.

### Flow rules (server enforces them, the client mirrors them)

- Before sending: screens 1–4 are free to move between. "Continue"/"Next" saves that screen's answers (`PUT /api/answers`). Each screen shown records a `screen_view`.
- "Send my answers" saves screen 4 and sets `submitted_at`. After that, writes to `A*`, `B*`, `C1`, `knowledge`, `feel_*` are refused.
- After sending, logging in again leads to screen 5.
- Screen 5 shows the newest approved `group_summary` with the label "Written by AI, approved by the facilitator", or the placeholder text if there is none. The "Does this summary reflect your view?" question is shown only when a summary exists, and accepted once (`summary_answered_at`).
- "Say this in simpler words" calls `GET /api/briefing/simpler`, which logs a `simpler_click` and returns the approved text. If there is no approved version, the button is hidden.

### Admin scripts

- `gen-codes --count 60 --testers 3 --out <file>`: inserts codes and writes the list to a file outside the repo for Milena. Records nothing about recipients.
- `approve-text`: adds a text record (for v1, the human-written simpler briefing, `author_type=human`) and records the approval (approver, time, status).
- `export --format json|csv`: answers, events, texts and codes (with the tester flag; no cookie data). By default testers are included with their flag, so Milena can filter. `--exclude-testers` drops them.

### Simpler briefing

I drafted it in `content/simpler-briefing.en.md` (same four points, no new facts, short sentences). Milena approved it on 29 Nov 2026.

### Accessibility and look

Semantic HTML, labelled fields, keyboard use, visible focus, enough contrast (WCAG 2.1 AA as the target, as the README says). Plain, calm styling with system fonts. Progress "n of 5", a "Back" button and the fixed footer on every screen, as the spec says.

### Testing

- Server: vitest, on a temporary database. Covers code checks, the save/send lock, approved-only gating, single summary answer, and export.
- End to end: one Playwright test walking a code through all five screens, plus a return visit.

### Deployment

A Dockerfile builds one image; the SQLite file sits on a volume. For the testers it runs on the Decidim server behind the existing web server under its own hostname.

## Left to the builder

Component structure, styling details, exact library versions, how errors read, the order of internal modules.
