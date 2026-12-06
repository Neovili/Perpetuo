// Usage: tsx scripts/gen-codes.ts --count 60 --testers 3 --out ~/codes-perpetuo.csv [--db ./data/perpetuo.db]
// Writes the list for NEOVILI to hand out. Nothing about who receives a code is recorded.
import { existsSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { formatCode, generateCode } from "../server/src/codes.ts";
import { openDb } from "../server/src/db.ts";
import { findCode, insertCodes } from "../server/src/store.ts";
import { need, parseArgs } from "./args.ts";

const { flags } = parseArgs(process.argv.slice(2));
const count = Number(need(flags, "count"));
const testers = Number(flags.testers ?? 0);
const out = resolve(need(flags, "out"));
if (!Number.isInteger(count) || count < 1 || !Number.isInteger(testers) || testers < 0 || testers > count) {
  console.error("--count must be a positive integer and --testers between 0 and --count");
  process.exit(1);
}
if (existsSync(out)) {
  console.error(`${out} already exists; refusing to overwrite.`);
  process.exit(1);
}

const db = openDb(resolve(typeof flags.db === "string" ? flags.db : (process.env.DB_PATH ?? "./data/perpetuo.db")));
const set = new Set<string>();
while (set.size < count) {
  const c = generateCode();
  if (!findCode(db, c)) set.add(c);
}
const all = [...set];
const now = new Date().toISOString();
insertCodes(db, all.slice(0, testers), true, now);
insertCodes(db, all.slice(testers), false, now);
writeFileSync(out, ["code,is_tester", ...all.map((c, i) => `${formatCode(c)},${i < testers ? 1 : 0}`)].join("\n") + "\n", {
  mode: 0o600,
});
console.log(`Wrote ${count} codes (${testers} tester) to ${out}`);
