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
