import { describe, expect, it } from "vitest";
import { ANSWER_COLUMNS, exportData, toCsv } from "../src/export.ts";
import { logEvent, recordConsent, saveAnswers } from "../src/store.ts";
import { addText } from "../src/texts.ts";
import { NOW, makeApp } from "./helpers.ts";

async function seeded() {
  const { db } = await makeApp(["ABCDEFGH", "UNUSED22"], ["TESTER22"]);
  for (const c of ["ABCDEFGH", "TESTER22"]) {
    recordConsent(db, c, NOW);
    saveAnswers(db, c, { A3: { choice: "mix", text: "both pay" }, C1: { text: "repair" } }, NOW);
    logEvent(db, c, "screen_view", 2, NOW);
  }
  addText(db, { kind: "group_summary", authorType: "agent", output: "s" }, NOW);
  return db;
}

describe("export", () => {
  it("wide row maps A3.text to A3_why, one row per consented code", async () => {
    const data = exportData(await seeded(), { excludeTesters: false });
    expect(data.answers).toHaveLength(2);
    const row = data.answers.find((r) => r.code === "ABCDEFGH")!;
    expect(row.A3).toBe("mix");
    expect(row.A3_why).toBe("both pay");
    expect(row.C1).toBe("repair");
    expect(row.is_tester).toBe(0);
    expect(Object.keys(row)).toEqual(ANSWER_COLUMNS);
  });

  it("excludeTesters drops tester codes everywhere", async () => {
    const data = exportData(await seeded(), { excludeTesters: true });
    for (const coll of [data.codes, data.answers, data.events]) {
      expect(coll.map((r) => r.code)).not.toContain("TESTER22");
    }
    expect(data.texts).toHaveLength(1);
  });

  it("toCsv quotes commas, quotes and newlines", () => {
    const csv = toCsv([{ a: 'x, "y"\nz', b: null, c: 3 }], ["a", "b", "c"]);
    expect(csv).toBe('a,b,c\r\n"x, ""y""\nz",,3\r\n');
  });

  it("toCsv neutralises spreadsheet formulas in text", () => {
    const csv = toCsv([{ a: "=HYPERLINK(\"x\")", b: "+1", c: "-x", d: "@SUM(A1)", e: -3, f: "ok" }], ["a", "b", "c", "d", "e", "f"]);
    expect(csv).toBe(`a,b,c,d,e,f\r\n"'=HYPERLINK(""x"")",'+1,'-x,'@SUM(A1),-3,ok\r\n`);
  });
});
