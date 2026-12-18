import { describe, expect, it } from "vitest";
import { findCode, insertCodes } from "../src/store.ts";
import { buildApp } from "../src/app.ts";
import { openDb } from "../src/db.ts";
import { NOW, SECRET, login, makeApp } from "./helpers.ts";

describe("session", () => {
  it("rejects an unknown code", async () => {
    const { app } = await makeApp();
    const res = await app.inject({ method: "POST", url: "/api/session", payload: { code: "ZZZZZZZZ", consent: true } });
    expect(res.statusCode).toBe(401);
    expect(res.json()).toEqual({ error: "invalid_code" });
  });

  it("requires consent", async () => {
    const { app } = await makeApp();
    const res = await app.inject({ method: "POST", url: "/api/session", payload: { code: "ABCDEFGH", consent: false } });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({ error: "consent_required" });
  });

  it("logs in, sets a signed httpOnly cookie and records consent", async () => {
    const { app, db } = await makeApp();
    const res = await app.inject({ method: "POST", url: "/api/session", payload: { code: "ABCDEFGH", consent: true } });
    expect(res.statusCode).toBe(200);
    const c = res.cookies.find((x) => x.name === "perpetuo_code");
    expect(c?.httpOnly).toBe(true);
    expect(c?.sameSite).toBe("Strict");
    expect(c?.value).not.toBe("ABCDEFGH");
    // Session cookie: ends when the browser closes, so the next person on a shared computer starts fresh.
    expect(c?.maxAge).toBeUndefined();
    expect(c?.expires).toBeUndefined();
    expect(findCode(db, "ABCDEFGH")?.consented_at).toBe(NOW);
  });

  it("normalizes typed code", async () => {
    const { app } = await makeApp();
    const res = await app.inject({ method: "POST", url: "/api/session", payload: { code: "abcd efgh", consent: true } });
    expect(res.statusCode).toBe(200);
  });

  it("state returns saved answers and lastScreen", async () => {
    const { app, db } = await makeApp();
    const cookie = await login(app);
    db.prepare("INSERT INTO answers (code, question_id, choice, text, updated_at) VALUES ('ABCDEFGH','knowledge','a_little',NULL,?)").run(NOW);
    db.prepare("INSERT INTO events (code, type, screen, at) VALUES ('ABCDEFGH','screen_view',3,?)").run(NOW);
    const res = await app.inject({ method: "GET", url: "/api/state", headers: { cookie } });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({
      submitted: false,
      summaryAnswered: false,
      lastScreen: 3,
      answers: { knowledge: { choice: "a_little", text: null } },
      simplerAvailable: false,
    });
  });

  it("state without cookie is 401", async () => {
    const { app } = await makeApp();
    expect((await app.inject({ method: "GET", url: "/api/state" })).statusCode).toBe(401);
  });

  it("tampered cookie is 401", async () => {
    const { app } = await makeApp(["ABCDEFGH", "HGFEDCBA"]);
    const cookie = await login(app);
    const forged = cookie.replace("ABCDEFGH", "HGFEDCBA");
    expect(forged).not.toBe(cookie);
    expect((await app.inject({ method: "GET", url: "/api/state", headers: { cookie: forged } })).statusCode).toBe(401);
    expect((await app.inject({ method: "GET", url: "/api/state", headers: { cookie: "perpetuo_code=HGFEDCBA" } })).statusCode).toBe(401);
  });

  it("cookie for a deleted code is 401", async () => {
    const { app, db } = await makeApp();
    const cookie = await login(app);
    db.prepare("DELETE FROM codes WHERE code='ABCDEFGH'").run();
    expect((await app.inject({ method: "GET", url: "/api/state", headers: { cookie } })).statusCode).toBe(401);
  });

  it("logout clears the cookie", async () => {
    const { app } = await makeApp();
    const cookie = await login(app);
    const res = await app.inject({ method: "POST", url: "/api/logout", headers: { cookie } });
    expect(res.statusCode).toBe(204);
    expect(res.cookies.find((c) => c.name === "perpetuo_code")?.value).toBe("");
  });

  it("rate limits after 10 attempts a minute", async () => {
    const { app } = await makeApp();
    const codes: number[] = [];
    for (let i = 0; i < 11; i++) {
      const r = await app.inject({ method: "POST", url: "/api/session", payload: { code: "ZZZZZZZZ", consent: true } });
      codes.push(r.statusCode);
    }
    expect(codes.slice(0, 10).every((c) => c === 401)).toBe(true);
    expect(codes[10]).toBe(429);
  });

  it("does not rate limit successful logins (shared Wi-Fi)", async () => {
    const codes = Array.from({ length: 12 }, (_, i) => `ABCDEFG${"23456789ABCD"[i]}`);
    const { app } = await makeApp(codes);
    for (const code of codes) {
      const r = await app.inject({ method: "POST", url: "/api/session", payload: { code, consent: true } });
      expect(r.statusCode).toBe(200);
    }
  });

  it("behind a proxy, limits failures per forwarded address", async () => {
    const app = await buildApp({ db: openDb(":memory:"), cookieSecret: SECRET, trustProxy: "127.0.0.1" });
    const bad = (ip: string) =>
      app.inject({ method: "POST", url: "/api/session", headers: { "x-forwarded-for": ip }, payload: { code: "ZZZZZZZZ", consent: true } });
    for (let i = 0; i < 10; i++) await bad("203.0.113.1");
    expect((await bad("203.0.113.1")).statusCode).toBe(429);
    expect((await bad("203.0.113.2")).statusCode).toBe(401);
  });

  it("limits the cookie to cookiePath when served under a path", async () => {
    const db = openDb(":memory:");
    insertCodes(db, ["ABCDEFGH"], false, NOW);
    const app = await buildApp({ db, cookieSecret: SECRET, now: () => NOW, cookiePath: "/perpetuo/" });
    const res = await app.inject({ method: "POST", url: "/api/session", payload: { code: "ABCDEFGH", consent: true } });
    expect(res.statusCode).toBe(200);
    expect(res.cookies.find((x) => x.name === "perpetuo_code")?.path).toBe("/perpetuo/");
    const out = await app.inject({ method: "POST", url: "/api/logout" });
    const cleared = out.cookies.find((x) => x.name === "perpetuo_code");
    expect(cleared?.path).toBe("/perpetuo/");
    expect(cleared?.value).toBe("");
  });

  it("uses path / for the cookie by default", async () => {
    const { app } = await makeApp();
    const res = await app.inject({ method: "POST", url: "/api/session", payload: { code: "ABCDEFGH", consent: true } });
    expect(res.cookies.find((x) => x.name === "perpetuo_code")?.path).toBe("/");
  });
});
