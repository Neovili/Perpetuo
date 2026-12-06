import { describe, expect, it } from "vitest";
import { formatCode, generateCode, normalizeCode } from "../src/codes.ts";

describe("codes", () => {
  it("generates 8 chars from the safe alphabet", () => {
    for (let i = 0; i < 1000; i++) expect(generateCode()).toMatch(/^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{8}$/);
  });
  it("formats as XXXX-XXXX", () => {
    expect(formatCode("ABCDEFGH")).toBe("ABCD-EFGH");
  });
  it("normalizes typed code", () => {
    expect(normalizeCode(" abcd-efgh ")).toBe("ABCDEFGH");
    expect(normalizeCode("abcd efgh")).toBe("ABCDEFGH");
  });
});
