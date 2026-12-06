import { describe, expect, it } from "vitest";
import { addText, decideText, getApprovedText } from "../src/texts.ts";
import { findCode, getAnswers } from "../src/store.ts";
import { NOW, login, makeApp } from "./helpers.ts";

const T1 = "2026-12-01T09:00:00.000Z";
const T2 = "2026-12-01T09:30:00.000Z";

async function setup() {
  const { app, db } = await makeApp();
  const cookie = await login(app);
  const get = (url: string) => app.inject({ method: "GET", url, headers: { cookie } });
  const feedback = (payload: Record<string, unknown>) =>
    app.inject({ method: "POST", url: "/api/summary-feedback", headers: { cookie }, payload });
  const submit = () => app.inject({ method: "POST", url: "/api/submit", headers: { cookie }, payload: { answers: {} } });
  return { app, db, get, feedback, submit };
}

const clicks = (db: import("better-sqlite3").Database) =>
  (db.prepare("SELECT COUNT(*) AS n FROM events WHERE type='simpler_click'").get() as { n: number }).n;

describe("texts", () => {
  it("does not serve a pending simpler briefing", async () => {
    const { db, get } = await setup();
    addText(db, { kind: "simpler_briefing", authorType: "human", author: "Test Author", output: "simple" }, T1);
    expect(getApprovedText(db, "simpler_briefing")).toBeUndefined();
    expect((await get("/api/briefing/simpler")).statusCode).toBe(404);
    expect((await get("/api/state")).json().simplerAvailable).toBe(false);
    expect(clicks(db)).toBe(0);
  });

  it("serves an approved simpler briefing and logs the click", async () => {
    const { db, get } = await setup();
    const id = addText(db, { kind: "simpler_briefing", authorType: "human", author: "Test Author", output: "simple" }, T1);
    decideText(db, id, { status: "approved", approver: "Milena Amaral" }, T2);
    const res = await get("/api/briefing/simpler");
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ text: "simple", authorType: "human" });
    expect(clicks(db)).toBe(1);
    expect((await get("/api/state")).json().simplerAvailable).toBe(true);
    const row = db.prepare("SELECT status, approver, decided_at FROM texts WHERE id = ?").get(id);
    expect(row).toEqual({ status: "approved", approver: "Milena Amaral", decided_at: T2 });
  });

  it("serves final_text when edited", async () => {
    const { db } = await setup();
    const id = addText(db, { kind: "group_summary", authorType: "agent", modelName: "m", modelVersion: "1", prompt: "p", output: "raw" }, T1);
    decideText(db, id, { status: "edited", approver: "Milena Amaral", finalText: "fixed" }, T2);
    expect(getApprovedText(db, "group_summary")).toEqual({ id, text: "fixed", authorType: "agent" });
  });

  it("does not serve a rejected text", async () => {
    const { db } = await setup();
    const id = addText(db, { kind: "group_summary", authorType: "agent", output: "raw" }, T1);
    decideText(db, id, { status: "rejected", approver: "Milena Amaral" }, T2);
    expect(getApprovedText(db, "group_summary")).toBeUndefined();
  });

  it("pending newer summary is not served", async () => {
    const { db } = await setup();
    const old = addText(db, { kind: "group_summary", authorType: "agent", output: "approved one" }, T1);
    decideText(db, old, { status: "approved", approver: "Milena Amaral" }, T1);
    addText(db, { kind: "group_summary", authorType: "agent", output: "pending one" }, T2);
    expect(getApprovedText(db, "group_summary")?.text).toBe("approved one");
  });

  it("edited needs finalText", async () => {
    const { db } = await setup();
    const id = addText(db, { kind: "group_summary", authorType: "agent", output: "raw" }, T1);
    expect(() => decideText(db, id, { status: "edited", approver: "Milena Amaral" }, T2)).toThrow();
  });

  it("summary is 403 before sending, null when none approved", async () => {
    const { get, submit } = await setup();
    expect((await get("/api/summary")).statusCode).toBe(403);
    await submit();
    expect((await get("/api/summary")).json()).toEqual({ summary: null });
  });

  it("feedback before sending is 403", async () => {
    const { feedback } = await setup();
    expect((await feedback({ choice: "yes" })).statusCode).toBe(403);
  });

  it("feedback without a summary is 409 no_summary", async () => {
    const { feedback, submit } = await setup();
    await submit();
    const res = await feedback({ choice: "yes" });
    expect(res.statusCode).toBe(409);
    expect(res.json()).toEqual({ error: "no_summary" });
  });

  it("feedback is stored once, then 409 already_answered", async () => {
    const { db, feedback, submit, get } = await setup();
    const id = addText(db, { kind: "group_summary", authorType: "agent", output: "summary" }, T1);
    decideText(db, id, { status: "approved", approver: "Milena Amaral" }, T1);
    await submit();
    expect((await get("/api/summary")).json()).toEqual({ summary: { id, text: "summary", authorType: "agent" } });
    expect((await feedback({ choice: "partly", text: "more on cost" })).statusCode).toBe(204);
    expect(getAnswers(db, "ABCDEFGH").summary_reflects).toEqual({ choice: "partly", text: "more on cost" });
    const row = findCode(db, "ABCDEFGH");
    expect(row?.summary_answered_at).toBe(NOW);
    expect(row?.summary_text_id).toBe(id);
    expect((await get("/api/state")).json().summaryAnswered).toBe(true);
    const again = await feedback({ choice: "yes" });
    expect(again.statusCode).toBe(409);
    expect(again.json()).toEqual({ error: "already_answered" });
  });

  it("feedback rejects a bad choice", async () => {
    const { db, feedback, submit } = await setup();
    const id = addText(db, { kind: "group_summary", authorType: "agent", output: "summary" }, T1);
    decideText(db, id, { status: "approved", approver: "Milena Amaral" }, T1);
    await submit();
    expect((await feedback({ choice: "maybe" })).statusCode).toBe(400);
  });
});
