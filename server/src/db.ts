import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

export type TextKind = "simpler_briefing" | "group_summary";
export type TextStatus = "pending" | "approved" | "edited" | "rejected";
export type AuthorType = "human" | "agent";

export interface CodeRow {
  code: string;
  is_tester: 0 | 1;
  created_at: string;
  consented_at: string | null;
  submitted_at: string | null;
  summary_answered_at: string | null;
  summary_text_id: number | null;
}

export interface TextRow {
  id: number;
  kind: TextKind;
  author_type: AuthorType;
  author: string | null;
  model_name: string | null;
  model_version: string | null;
  prompt: string | null;
  output: string;
  final_text: string | null;
  status: TextStatus;
  approver: string | null;
  decided_at: string | null;
  created_at: string;
  meta: string | null;
}

export interface EventRow {
  id: number;
  code: string;
  type: "screen_view" | "simpler_click";
  screen: number | null;
  at: string;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS texts (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('simpler_briefing','group_summary')),
  author_type TEXT NOT NULL CHECK (author_type IN ('human','agent')),
  author TEXT,
  model_name TEXT,
  model_version TEXT,
  prompt TEXT,
  output TEXT NOT NULL,
  final_text TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','edited','rejected')),
  approver TEXT,
  decided_at TEXT,
  created_at TEXT NOT NULL,
  meta TEXT
);
CREATE TABLE IF NOT EXISTS codes (
  code TEXT PRIMARY KEY,
  is_tester INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  consented_at TEXT,
  submitted_at TEXT,
  summary_answered_at TEXT,
  summary_text_id INTEGER REFERENCES texts(id)
);
CREATE TABLE IF NOT EXISTS answers (
  code TEXT NOT NULL REFERENCES codes(code),
  question_id TEXT NOT NULL,
  choice TEXT,
  text TEXT,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (code, question_id)
);
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL REFERENCES codes(code),
  type TEXT NOT NULL CHECK (type IN ('screen_view','simpler_click')),
  screen INTEGER,
  at TEXT NOT NULL
);
`;

export function openDb(file: string): Database.Database {
  if (file !== ":memory:") mkdirSync(dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(SCHEMA);
  return db;
}
