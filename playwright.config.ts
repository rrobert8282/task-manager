import { defineConfig } from "@playwright/test"

// End-to-end tests against a production build on :3100 with a throwaway local database,
// so a dev server on :3000 and its .pglite/ are left alone.
export default defineConfig({
  testDir: "e2e",
  testMatch: "*.e2e.ts",
  timeout: 60_000,
  workers: 1,
  use: { baseURL: "http://localhost:3100" },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: {
    command: "rm -rf .pglite-e2e && next build && next start -p 3100",
    url: "http://localhost:3100/api/health",
    timeout: 240_000,
    // An empty DATABASE_URL wins over .env files, which Next.js would otherwise load (even production ones).
    env: { LOCAL_DB: ".pglite-e2e", SECRET_KEY: "e2e", DATABASE_URL: process.env.E2E_DATABASE_URL ?? "" },
  },
})
