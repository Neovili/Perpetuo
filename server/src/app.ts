import cookie from "@fastify/cookie";
import fastifyStatic from "@fastify/static";
import { existsSync } from "node:fs";
import type Database from "better-sqlite3";
import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from "fastify";
import { normalizeCode } from "./codes.ts";
import { findCode, getAnswers, lastScreen, logEvent, markSubmitted, recordConsent, saveAnswers } from "./store.ts";
import { getApprovedText } from "./texts.ts";
import { HttpError, validateAnswers } from "./validate.ts";

export const COOKIE = "perpetuo_code";

// Failed code attempts per client address, kept in memory only (never written anywhere).
const MAX_FAILURES = 10;
const WINDOW_MS = 60_000;

function failureLimiter() {
  const seen = new Map<string, { count: number; resetAt: number }>();
  return {
    blocked(key: string): boolean {
      const e = seen.get(key);
      if (!e) return false;
      if (Date.now() > e.resetAt) {
        seen.delete(key);
        return false;
      }
      return e.count >= MAX_FAILURES;
    },
    fail(key: string): void {
      const now = Date.now();
      if (seen.size > 10_000) for (const [k, v] of seen) if (now > v.resetAt) seen.delete(k);
      const e = seen.get(key);
      if (!e || now > e.resetAt) seen.set(key, { count: 1, resetAt: now + WINDOW_MS });
      else e.count++;
    },
  };
}

export interface AppOptions {
  db: Database.Database;
  cookieSecret: string;
  staticDir?: string;
  now?: () => string;
  /** Addresses of the reverse proxy in front of the app (e.g. "127.0.0.1" or "loopback"), so req.ip is the participant's address. */
  trustProxy?: string;
  /** Path the sign-in cookie is limited to, e.g. "/perpetuo/" when the app is served under a path. Default "/". */
  cookiePath?: string;
}

declare module "fastify" {
  interface FastifyRequest {
    code: string;
  }
}

export async function buildApp(opts: AppOptions): Promise<FastifyInstance> {
  const { db } = opts;
  const now = opts.now ?? (() => new Date().toISOString());
  const cookiePath = opts.cookiePath || "/";
  // Logger off: request logs carry IP addresses, which we never keep.
  const app = Fastify({ logger: false, trustProxy: opts.trustProxy || false });

  await app.register(cookie, { secret: opts.cookieSecret });
  app.decorateRequest("code", "");
  app.setErrorHandler((err, _req, reply) => {
    if (err instanceof HttpError) return reply.code(err.status).send({ error: err.error });
    const status = (err as { statusCode?: number }).statusCode ?? 500;
    return reply.code(status).send({ error: status === 429 ? "too_many" : status < 500 ? "bad_request" : "server_error" });
  });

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
      simplerAvailable: getApprovedText(db, "simpler_briefing") !== undefined,
    };
  };

  const limiter = failureLimiter();

  app.post<{ Body: { code?: unknown; consent?: unknown } }>(
    "/api/session",
    async (req, reply) => {
      if (limiter.blocked(req.ip)) return reply.code(429).send({ error: "too_many" });
      const code = typeof req.body?.code === "string" ? normalizeCode(req.body.code) : "";
      if (!code || !findCode(db, code)) {
        limiter.fail(req.ip);
        return reply.code(401).send({ error: "invalid_code" });
      }
      if (req.body?.consent !== true) return reply.code(400).send({ error: "consent_required" });
      recordConsent(db, code, now());
      reply.setCookie(COOKIE, code, {
        signed: true,
        httpOnly: true,
        sameSite: "strict",
        secure: process.env.NODE_ENV === "production",
        path: cookiePath,
        // No maxAge: a session cookie, gone when the browser closes. Participants return with their code.
      });
      return state(code);
    },
  );

  app.get("/api/state", { preHandler: requireCode }, async (req) => state(req.code));

  app.put<{ Body: { answers?: unknown } }>("/api/answers", { preHandler: requireCode }, async (req, reply) => {
    const answers = validateAnswers(req.body?.answers, [2, 3, 4]);
    if (findCode(db, req.code)!.submitted_at) throw new HttpError(409, "locked");
    saveAnswers(db, req.code, answers, now());
    return reply.code(204).send();
  });

  app.post<{ Body: { answers?: unknown } }>("/api/submit", { preHandler: requireCode }, async (req, reply) => {
    const answers = validateAnswers(req.body?.answers ?? {}, [2, 3, 4]);
    db.transaction(() => {
      if (findCode(db, req.code)!.submitted_at) throw new HttpError(409, "already_submitted");
      const t = now();
      saveAnswers(db, req.code, answers, t);
      markSubmitted(db, req.code, t);
    })();
    return reply.code(204).send();
  });

  app.post<{ Body: { type?: unknown; screen?: unknown } }>("/api/events", { preHandler: requireCode }, async (req, reply) => {
    const { type, screen } = req.body ?? {};
    if (type !== "screen_view" || !Number.isInteger(screen) || (screen as number) < 1 || (screen as number) > 5) {
      throw new HttpError(400, "invalid_event");
    }
    logEvent(db, req.code, "screen_view", screen as number, now());
    return reply.code(204).send();
  });

  app.get("/api/briefing/simpler", { preHandler: requireCode }, async (req) => {
    const t = getApprovedText(db, "simpler_briefing");
    if (!t) throw new HttpError(404, "none");
    logEvent(db, req.code, "simpler_click", 2, now());
    return { text: t.text, authorType: t.authorType };
  });

  app.get("/api/summary", { preHandler: requireCode }, async (req) => {
    if (!findCode(db, req.code)!.submitted_at) throw new HttpError(403, "not_submitted");
    const t = getApprovedText(db, "group_summary");
    return { summary: t ? { id: t.id, text: t.text, authorType: t.authorType } : null };
  });

  app.post<{ Body: { choice?: unknown; text?: unknown } }>(
    "/api/summary-feedback",
    { preHandler: requireCode },
    async (req, reply) => {
      const answers = validateAnswers({ summary_reflects: { choice: req.body?.choice, text: req.body?.text ?? null } }, [5]);
      if (typeof req.body?.choice !== "string") throw new HttpError(400, "invalid_answers");
      db.transaction(() => {
        const row = findCode(db, req.code)!;
        if (!row.submitted_at) throw new HttpError(403, "not_submitted");
        if (row.summary_answered_at) throw new HttpError(409, "already_answered");
        const t = getApprovedText(db, "group_summary");
        if (!t) throw new HttpError(409, "no_summary");
        const at = now();
        saveAnswers(db, req.code, answers, at);
        db.prepare("UPDATE codes SET summary_answered_at = ?, summary_text_id = ? WHERE code = ?").run(at, t.id, req.code);
      })();
      return reply.code(204).send();
    },
  );

  app.post("/api/logout", async (_req, reply) => {
    reply.clearCookie(COOKIE, {
      path: cookiePath,
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
    });
    return reply.code(204).send();
  });

  // The built front end, with index.html as the fallback for any non-API path.
  if (opts.staticDir && existsSync(opts.staticDir)) {
    await app.register(fastifyStatic, { root: opts.staticDir, wildcard: false });
    app.setNotFoundHandler((req, reply) => {
      if (req.method === "GET" && !req.url.startsWith("/api/")) return reply.sendFile("index.html");
      return reply.code(404).send({ error: "not_found" });
    });
  }

  return app;
}
