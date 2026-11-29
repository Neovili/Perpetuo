import cookie from "@fastify/cookie";
import rateLimit from "@fastify/rate-limit";
import type Database from "better-sqlite3";
import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from "fastify";
import { normalizeCode } from "./codes.ts";
import { findCode, getAnswers, lastScreen, recordConsent } from "./store.ts";

export const COOKIE = "perpetuo_code";
const COOKIE_MAX_AGE = 120 * 24 * 3600; // seconds, covers the pilot

export interface AppOptions {
  db: Database.Database;
  cookieSecret: string;
  staticDir?: string;
  now?: () => string;
}

declare module "fastify" {
  interface FastifyRequest {
    code: string;
  }
}

export async function buildApp(opts: AppOptions): Promise<FastifyInstance> {
  const { db } = opts;
  const now = opts.now ?? (() => new Date().toISOString());
  // Logger off: request logs carry IP addresses, which we never keep.
  const app = Fastify({ logger: false });

  await app.register(cookie, { secret: opts.cookieSecret });
  await app.register(rateLimit, { global: false });
  app.decorateRequest("code", "");

  const requireCode = async (req: FastifyRequest, reply: FastifyReply) => {
    const raw = req.cookies[COOKIE];
    const un = raw ? req.unsignCookie(raw) : null;
    if (!un?.valid || !un.value || !findCode(db, un.value)) {
      return reply.code(401).send({ error: "unauthorized" });
    }
    req.code = un.value;
  };

  const state = (code: string) => {
    const row = findCode(db, code)!;
    return {
      submitted: row.submitted_at !== null,
      summaryAnswered: row.summary_answered_at !== null,
      lastScreen: lastScreen(db, code),
      answers: getAnswers(db, code),
      simplerAvailable: false,
    };
  };

  app.post<{ Body: { code?: unknown; consent?: unknown } }>(
    "/api/session",
    { config: { rateLimit: { max: 10, timeWindow: "1 minute" } } },
    async (req, reply) => {
      const code = typeof req.body?.code === "string" ? normalizeCode(req.body.code) : "";
      if (!code || !findCode(db, code)) return reply.code(401).send({ error: "invalid_code" });
      if (req.body?.consent !== true) return reply.code(400).send({ error: "consent_required" });
      recordConsent(db, code, now());
      reply.setCookie(COOKIE, code, {
        signed: true,
        httpOnly: true,
        sameSite: "strict",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: COOKIE_MAX_AGE,
      });
      return state(code);
    },
  );

  app.get("/api/state", { preHandler: requireCode }, async (req) => state(req.code));

  app.post("/api/logout", async (_req, reply) => {
    reply.clearCookie(COOKIE, { path: "/" });
    return reply.code(204).send();
  });

  return app;
}
