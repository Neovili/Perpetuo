import { defineConfig } from "@playwright/test";

export const E2E_DB = "e2e/.tmp/e2e.db";
const PORT = 4173;

export default defineConfig({
  testDir: "e2e",
  workers: 1, // texts are global state in one database
  fullyParallel: false,
  use: { baseURL: `http://127.0.0.1:${PORT}` },
  webServer: {
    command: `rm -rf e2e/.tmp && mkdir -p e2e/.tmp && npm run build -w web && tsx server/src/index.ts`,
    url: `http://127.0.0.1:${PORT}/`,
    env: { DB_PATH: E2E_DB, PORT: String(PORT), COOKIE_SECRET: "e2e-secret-e2e-secret-e2e-secret-0001", STATIC_DIR: "web/dist" },
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
