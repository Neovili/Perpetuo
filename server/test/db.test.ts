import { describe, expect, it } from "vitest";
import { openDb } from "../src/db.ts";

describe("openDb", () => {
  it("opens schema", () => {
    const db = openDb(":memory:");
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
      .all()
      .map((r) => (r as { name: string }).name);
    expect(tables).toEqual(["answers", "codes", "events", "texts"]);
  });

  it("rejects bad status", () => {
    const db = openDb(":memory:");
    expect(() =>
      db
        .prepare(
          "INSERT INTO texts (kind, author_type, output, status, created_at) VALUES ('simpler_briefing','human','x','maybe','2026-01-01T00:00:00Z')",
        )
        .run(),
    ).toThrow(/CHECK constraint/);
  });
});
