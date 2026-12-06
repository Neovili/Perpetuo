import type Database from "better-sqlite3";
import type { QuestionId } from "../../content/questions.ts";
import type { CodeRow } from "./db.ts";

export type Screen = 1 | 2 | 3 | 4 | 5;
export type AnswerValue = { choice?: string | null; text?: string | null };
export type Answers = Partial<Record<QuestionId, AnswerValue>>;

export function insertCodes(db: Database.Database, codes: string[], isTester: boolean, now: string): void {
  const stmt = db.prepare("INSERT INTO codes (code, is_tester, created_at) VALUES (?, ?, ?)");
  db.transaction(() => {
    for (const c of codes) stmt.run(c, isTester ? 1 : 0, now);
  })();
}

export function findCode(db: Database.Database, code: string): CodeRow | undefined {
  return db.prepare("SELECT * FROM codes WHERE code = ?").get(code) as CodeRow | undefined;
}

export function recordConsent(db: Database.Database, code: string, now: string): void {
  db.prepare("UPDATE codes SET consented_at = ? WHERE code = ? AND consented_at IS NULL").run(now, code);
}

export function getAnswers(db: Database.Database, code: string): Answers {
  const rows = db.prepare("SELECT question_id, choice, text FROM answers WHERE code = ?").all(code) as {
    question_id: QuestionId;
    choice: string | null;
    text: string | null;
  }[];
  const out: Answers = {};
  for (const r of rows) out[r.question_id] = { choice: r.choice, text: r.text };
  return out;
}

export function lastScreen(db: Database.Database, code: string): Screen {
  const row = findCode(db, code);
  if (row?.submitted_at) return 5;
  const r = db.prepare("SELECT MAX(screen) AS s FROM events WHERE code = ? AND type = 'screen_view'").get(code) as {
    s: number | null;
  };
  const s = r.s ?? 1;
  return (s >= 1 && s <= 4 ? s : 1) as Screen;
}

export function saveAnswers(db: Database.Database, code: string, answers: Answers, now: string): void {
  const get = db.prepare("SELECT choice, text FROM answers WHERE code = ? AND question_id = ?");
  const upsert = db.prepare(
    `INSERT INTO answers (code, question_id, choice, text, updated_at) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (code, question_id) DO UPDATE SET choice = excluded.choice, text = excluded.text, updated_at = excluded.updated_at`,
  );
  db.transaction(() => {
    for (const [id, v] of Object.entries(answers) as [QuestionId, AnswerValue][]) {
      const prev = get.get(code, id) as { choice: string | null; text: string | null } | undefined;
      const choice = v.choice === undefined ? (prev?.choice ?? null) : v.choice;
      const text = v.text === undefined ? (prev?.text ?? null) : v.text;
      upsert.run(code, id, choice, text, now);
    }
  })();
}

export function markSubmitted(db: Database.Database, code: string, now: string): void {
  db.prepare("UPDATE codes SET submitted_at = ? WHERE code = ? AND submitted_at IS NULL").run(now, code);
}

export function logEvent(
  db: Database.Database,
  code: string,
  type: "screen_view" | "simpler_click",
  screen: number | null,
  now: string,
): void {
  db.prepare("INSERT INTO events (code, type, screen, at) VALUES (?, ?, ?, ?)").run(code, type, screen, now);
}
