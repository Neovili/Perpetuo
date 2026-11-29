// Export answers, events, texts (agent log) and codes for analysis outside the app.
//   tsx scripts/export.ts --format json --out ./export [--exclude-testers] [--db ./data/perpetuo.db]
//   tsx scripts/export.ts --format csv  --out ./export
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { openDb } from "../server/src/db.ts";
import { ANSWER_COLUMNS, exportData, toCsv } from "../server/src/export.ts";
import { need, parseArgs } from "./args.ts";

const { flags } = parseArgs(process.argv.slice(2));
const format = need(flags, "format");
if (format !== "json" && format !== "csv") {
  console.error("--format must be json or csv");
  process.exit(1);
}
const out = resolve(need(flags, "out"));
const db = openDb(resolve(typeof flags.db === "string" ? flags.db : (process.env.DB_PATH ?? "./data/perpetuo.db")));
const data = exportData(db, { excludeTesters: flags["exclude-testers"] === true });
mkdirSync(out, { recursive: true });

if (format === "json") {
  writeFileSync(join(out, "export.json"), JSON.stringify(data, null, 2));
} else {
  writeFileSync(join(out, "answers.csv"), toCsv(data.answers, ANSWER_COLUMNS));
  writeFileSync(join(out, "events.csv"), toCsv(data.events as never, ["id", "code", "type", "screen", "at"]));
  const textCols = ["id", "kind", "author_type", "author", "model_name", "model_version", "prompt", "output",
    "final_text", "status", "approver", "decided_at", "created_at", "meta"];
  writeFileSync(join(out, "texts.csv"), toCsv(data.texts as never, textCols));
}
console.log(`Exported ${data.answers.length} participants, ${data.events.length} events, ${data.texts.length} texts to ${out}`);
