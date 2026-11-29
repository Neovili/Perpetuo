// Manage texts shown to participants (the agent log). Participants see only approved or edited texts.
//   tsx scripts/texts.ts add --kind simpler_briefing --author-type human --author "Nikita Karpachev" --file content/simpler-briefing.en.md
//   tsx scripts/texts.ts decide --id 1 --status approved --approver "Milena Amaral"
//   tsx scripts/texts.ts decide --id 2 --status edited --approver "Milena Amaral" --final-file fixed.md
//   tsx scripts/texts.ts list
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { AuthorType, TextKind } from "../server/src/db.ts";
import { openDb } from "../server/src/db.ts";
import { addText, decideText, listTexts, type Decision } from "../server/src/texts.ts";
import { need, parseArgs } from "./args.ts";

const { positional, flags } = parseArgs(process.argv.slice(2));
const db = openDb(resolve(typeof flags.db === "string" ? flags.db : (process.env.DB_PATH ?? "./data/perpetuo.db")));
const now = new Date().toISOString();
const fail = (m: string): never => {
  console.error(m);
  process.exit(1);
};

switch (positional[0]) {
  case "add": {
    const kind = need(flags, "kind") as TextKind;
    const authorType = need(flags, "author-type") as AuthorType;
    if (!["simpler_briefing", "group_summary"].includes(kind)) fail("--kind must be simpler_briefing or group_summary");
    if (!["human", "agent"].includes(authorType)) fail("--author-type must be human or agent");
    const output = readFileSync(need(flags, "file"), "utf8").trim();
    const id = addText(
      db,
      {
        kind,
        authorType,
        author: typeof flags.author === "string" ? flags.author : undefined,
        modelName: typeof flags.model === "string" ? flags.model : undefined,
        modelVersion: typeof flags["model-version"] === "string" ? flags["model-version"] : undefined,
        prompt: typeof flags["prompt-file"] === "string" ? readFileSync(flags["prompt-file"], "utf8") : undefined,
        output,
      },
      now,
    );
    console.log(`Added text ${id} (${kind}, pending)`);
    break;
  }
  case "decide": {
    const status = need(flags, "status") as Decision["status"];
    if (!["approved", "edited", "rejected"].includes(status)) fail("--status must be approved, edited or rejected");
    const finalText = typeof flags["final-file"] === "string" ? readFileSync(flags["final-file"], "utf8").trim() : undefined;
    decideText(db, Number(need(flags, "id")), { status, approver: need(flags, "approver"), finalText }, now);
    console.log(`Text ${flags.id}: ${status}`);
    break;
  }
  case "list":
    for (const t of listTexts(db)) {
      console.log(`${t.id}\t${t.kind}\t${t.author_type}\t${t.status}\t${t.approver ?? "-"}\t${t.created_at}\t${t.output.slice(0, 50).replace(/\n/g, " ")}`);
    }
    break;
  default:
    fail("Usage: texts.ts add|decide|list (see the top of this file)");
}
