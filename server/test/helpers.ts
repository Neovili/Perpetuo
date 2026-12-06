import type Database from "better-sqlite3";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../src/app.ts";
import { openDb } from "../src/db.ts";
import { insertCodes } from "../src/store.ts";

export const SECRET = "test-secret-test-secret-test-secret-123";
export const NOW = "2026-12-01T10:00:00.000Z";

export async function makeApp(codes: string[] = ["ABCDEFGH"], testers: string[] = []) {
  const db: Database.Database = openDb(":memory:");
  insertCodes(db, codes, false, NOW);
  if (testers.length) insertCodes(db, testers, true, NOW);
  const app: FastifyInstance = await buildApp({ db, cookieSecret: SECRET, now: () => NOW });
  return { app, db };
}

export async function login(app: FastifyInstance, code = "ABCDEFGH"): Promise<string> {
  const res = await app.inject({ method: "POST", url: "/api/session", payload: { code, consent: true } });
  if (res.statusCode !== 200) throw new Error(`login failed: ${res.statusCode} ${res.body}`);
  const cookie = res.cookies.find((c) => c.name === "perpetuo_code");
  if (!cookie) throw new Error("no cookie");
  return `perpetuo_code=${cookie.value}`;
}
