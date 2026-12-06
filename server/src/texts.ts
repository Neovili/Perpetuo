// The texts table is the agent log: one row per agent call or per human-written text.
// Participants only ever see rows with status approved or edited.
import type Database from "better-sqlite3";
import type { AuthorType, TextKind, TextRow } from "./db.ts";

export interface NewText {
  kind: TextKind;
  authorType: AuthorType;
  author?: string;
  modelName?: string;
  modelVersion?: string;
  prompt?: string;
  output: string;
  meta?: object;
}

export interface Decision {
  status: "approved" | "edited" | "rejected";
  approver: string;
  finalText?: string;
}

export function addText(db: Database.Database, t: NewText, now: string): number {
  const r = db
    .prepare(
      `INSERT INTO texts (kind, author_type, author, model_name, model_version, prompt, output, status, created_at, meta)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
    )
    .run(
      t.kind,
      t.authorType,
      t.author ?? null,
      t.modelName ?? null,
      t.modelVersion ?? null,
      t.prompt ?? null,
      t.output,
      now,
      t.meta ? JSON.stringify(t.meta) : null,
    );
  return Number(r.lastInsertRowid);
}

export function decideText(db: Database.Database, id: number, d: Decision, now: string): void {
  if (d.status === "edited" && !d.finalText) throw new Error("An edited text needs finalText");
  if (!d.approver) throw new Error("A decision needs an approver");
  const r = db
    .prepare("UPDATE texts SET status = ?, approver = ?, final_text = ?, decided_at = ? WHERE id = ?")
    .run(d.status, d.approver, d.status === "edited" ? d.finalText : null, now, id);
  if (r.changes !== 1) throw new Error(`No text with id ${id}`);
}

export function getApprovedText(
  db: Database.Database,
  kind: TextKind,
): { id: number; text: string; authorType: AuthorType } | undefined {
  const row = db
    .prepare(
      `SELECT * FROM texts WHERE kind = ? AND status IN ('approved','edited')
       ORDER BY created_at DESC, id DESC LIMIT 1`,
    )
    .get(kind) as TextRow | undefined;
  if (!row) return undefined;
  return { id: row.id, text: row.final_text ?? row.output, authorType: row.author_type };
}

export function listTexts(db: Database.Database): TextRow[] {
  return db.prepare("SELECT * FROM texts ORDER BY id").all() as TextRow[];
}
