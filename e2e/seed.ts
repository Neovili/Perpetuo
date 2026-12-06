// Writes directly into the e2e database used by the running server.
import { generateCode, formatCode } from "../server/src/codes.ts";
import { openDb } from "../server/src/db.ts";
import { insertCodes } from "../server/src/store.ts";
import { addText, decideText } from "../server/src/texts.ts";

const db = () => openDb("e2e/.tmp/e2e.db");
const now = () => new Date().toISOString();

/** Creates a fresh code and returns it as a participant would type it. */
export function newCode(): string {
  const c = generateCode();
  const d = db();
  insertCodes(d, [c], false, now());
  d.close();
  return formatCode(c);
}

export function clearTexts(): void {
  const d = db();
  d.prepare("UPDATE codes SET summary_text_id = NULL").run();
  d.prepare("DELETE FROM texts").run();
  d.close();
}

export function approvedText(kind: "simpler_briefing" | "group_summary", output: string, authorType: "human" | "agent"): void {
  const d = db();
  const id = addText(d, { kind, authorType, output }, now());
  decideText(d, id, { status: "approved", approver: "E2E" }, now());
  d.close();
}
