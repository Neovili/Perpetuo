import { resolve } from "node:path";
import { buildApp } from "./app.ts";
import { openDb } from "./db.ts";

const secret = process.env.COOKIE_SECRET ?? "";
if (secret.length < 32) {
  console.error("COOKIE_SECRET must be set and at least 32 characters long.");
  process.exit(1);
}

const port = Number(process.env.PORT ?? 3000);
const db = openDb(resolve(process.env.DB_PATH ?? "./data/perpetuo.db"));
const app = await buildApp({
  db,
  cookieSecret: secret,
  staticDir: resolve(process.env.STATIC_DIR ?? "web/dist"),
  trustProxy: process.env.TRUST_PROXY || undefined,
  cookiePath: process.env.COOKIE_PATH || undefined,
});
await app.listen({ port, host: process.env.HOST ?? "127.0.0.1" });
console.log(`Perpetuo listening on port ${port}`);
