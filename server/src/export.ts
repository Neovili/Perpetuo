import type Database from "better-sqlite3";
import type { CodeRow, EventRow, TextRow } from "./db.ts";

export const ANSWER_COLUMNS = [
  "code", "is_tester", "consented_at", "submitted_at",
  "knowledge", "feel_a", "feel_b",
  "A1", "A2", "A3", "A3_why", "B1", "B2", "B3", "B3_why", "C1",
  "summary_reflects", "summary_missing", "summary_text_id",
];

export type WideRow = Record<string, string | number | null>;

export interface ExportData {
  exportedAt: string;
  codes: CodeRow[];
  answers: WideRow[];
  events: EventRow[];
  texts: TextRow[];
}

// For choice_why questions the free text goes to <id>_why; summary_reflects text is "What is missing?".
const TEXT_COLUMN: Record<string, string> = { A3: "A3_why", B3: "B3_why", summary_reflects: "summary_missing" };

export function exportData(db: Database.Database, opts: { excludeTesters: boolean }): ExportData {
  const where = opts.excludeTesters ? "WHERE c.is_tester = 0" : "";
  const codes = db.prepare(`SELECT c.* FROM codes c ${where} ORDER BY c.code`).all() as CodeRow[];
  const keep = new Set(codes.map((c) => c.code));
  const answerRows = db.prepare("SELECT code, question_id, choice, text FROM answers ORDER BY code").all() as {
    code: string; question_id: string; choice: string | null; text: string | null;
  }[];

  const wide = new Map<string, WideRow>();
  for (const c of codes) {
    if (!c.consented_at) continue;
    const row: WideRow = Object.fromEntries(ANSWER_COLUMNS.map((k) => [k, null]));
    Object.assign(row, {
      code: c.code, is_tester: c.is_tester, consented_at: c.consented_at,
      submitted_at: c.submitted_at, summary_text_id: c.summary_text_id,
    });
    wide.set(c.code, row);
  }
  for (const a of answerRows) {
    const row = wide.get(a.code);
    if (!row) continue;
    const textCol = TEXT_COLUMN[a.question_id];
    if (textCol) {
      row[a.question_id] = a.choice;
      row[textCol] = a.text;
    } else row[a.question_id] = a.choice ?? a.text;
  }

  const events = (db.prepare("SELECT * FROM events ORDER BY id").all() as EventRow[]).filter((e) => keep.has(e.code));
  const texts = db.prepare("SELECT * FROM texts ORDER BY id").all() as TextRow[];
  return { exportedAt: new Date().toISOString(), codes, answers: [...wide.values()], events, texts };
}

function cell(v: unknown): string {
  if (v === null || v === undefined) return "";
  let s = String(v);
  // Free text starting with = + - @ (or tab/CR) would run as a formula in Excel; a leading ' keeps it as text.
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: Record<string, unknown>[], columns: string[]): string {
  const lines = [columns.join(","), ...rows.map((r) => columns.map((c) => cell(r[c])).join(","))];
  return lines.join("\r\n") + "\r\n";
}
