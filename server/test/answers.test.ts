import { describe, expect, it } from "vitest";
import { findCode, getAnswers } from "../src/store.ts";
import { NOW, login, makeApp } from "./helpers.ts";

async function setup() {
  const { app, db } = await makeApp();
  const cookie = await login(app);
  const put = (answers: unknown) => app.inject({ method: "PUT", url: "/api/answers", headers: { cookie }, payload: { answers } });
  const submit = (answers: unknown = {}) => app.inject({ method: "POST", url: "/api/submit", headers: { cookie }, payload: { answers } });
  const event = (payload: Record<string, unknown>) => app.inject({ method: "POST", url: "/api/events", headers: { cookie }, payload });
  return { app, db, cookie, put, submit, event };
}

describe("answers", () => {
  it("saves and reads back a choice with why", async () => {
    const { db, put } = await setup();
    expect((await put({ A3: { choice: "mix", text: "because" } })).statusCode).toBe(204);
    expect(getAnswers(db, "ABCDEFGH")).toEqual({ A3: { choice: "mix", text: "because" } });
  });

  it("overwrites and clears with null", async () => {
    const { db, put } = await setup();
    await put({ A3: { choice: "mix", text: "because" } });
    await put({ A3: { choice: "unsure", text: null } });
    expect(getAnswers(db, "ABCDEFGH")).toEqual({ A3: { choice: "unsure", text: null } });
  });

  it("rejects an unknown question id", async () => {
    const { put } = await setup();
    const res = await put({ Z9: { text: "x" } });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({ error: "invalid_answers" });
  });

  it("rejects a choice not in the options", async () => {
    const { put } = await setup();
    expect((await put({ feel_a: { choice: "great" } })).statusCode).toBe(400);
  });

  it("rejects a choice on a text question", async () => {
    const { put } = await setup();
    expect((await put({ C1: { choice: "mix" } })).statusCode).toBe(400);
  });

  it("rejects summary_reflects on PUT", async () => {
    const { put } = await setup();
    expect((await put({ summary_reflects: { choice: "yes" } })).statusCode).toBe(400);
  });

  it("rejects text over 5000 chars", async () => {
    const { put } = await setup();
    const res = await put({ C1: { text: "x".repeat(5001) } });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({ error: "text_too_long" });
    expect((await put({ C1: { text: "x".repeat(5000) } })).statusCode).toBe(204);
  });

  it("submit saves and marks submitted", async () => {
    const { db, submit } = await setup();
    expect((await submit({ C1: { text: "rule" } })).statusCode).toBe(204);
    expect(findCode(db, "ABCDEFGH")?.submitted_at).toBe(NOW);
    expect(getAnswers(db, "ABCDEFGH").C1).toEqual({ choice: null, text: "rule" });
  });

  it("second submit is 409", async () => {
    const { submit } = await setup();
    await submit();
    const res = await submit({ C1: { text: "changed" } });
    expect(res.statusCode).toBe(409);
    expect(res.json()).toEqual({ error: "already_submitted" });
  });

  it("PUT after submit is 409 and leaves the answer unchanged", async () => {
    const { db, put, submit } = await setup();
    await submit({ A1: { text: "first" } });
    const res = await put({ A1: { text: "second" } });
    expect(res.statusCode).toBe(409);
    expect(res.json()).toEqual({ error: "locked" });
    expect(getAnswers(db, "ABCDEFGH").A1?.text).toBe("first");
  });

  it("stores a screen_view event", async () => {
    const { db, event } = await setup();
    expect((await event({ type: "screen_view", screen: 2 })).statusCode).toBe(204);
    expect(db.prepare("SELECT code, type, screen, at FROM events").all()).toEqual([
      { code: "ABCDEFGH", type: "screen_view", screen: 2, at: NOW },
    ]);
  });

  it("rejects screen 6 and simpler_click on /api/events", async () => {
    const { event } = await setup();
    expect((await event({ type: "screen_view", screen: 6 })).statusCode).toBe(400);
    expect((await event({ type: "simpler_click", screen: 2 })).statusCode).toBe(400);
  });

  it("answers need a session", async () => {
    const { app } = await setup();
    expect((await app.inject({ method: "PUT", url: "/api/answers", payload: { answers: {} } })).statusCode).toBe(401);
  });
});
