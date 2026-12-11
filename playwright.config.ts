import { defineConfig } from "@playwright/test"

// End-to-end tests against a production build served over HTTPS on :3100 (e2e/https.mjs), with a
// throwaway certificate and local database, so a dev server on :3000 and its .pglite/ are left alone.
const cert = "mkdir -p .e2e-cert && openssl req -x509 -newkey rsa:2048 -nodes -days 7 -subj /CN=localhost " +
  "-addext subjectAltName=DNS:localhost -keyout .e2e-cert/key.pem -out .e2e-cert/cert.pem 2>/dev/null"

export default defineConfig({
  testDir: "e2e",
  testMatch: "*.e2e.ts",
  timeout: 60_000,
  workers: 1,
  use: { baseURL: "https://localhost:3100", ignoreHTTPSErrors: true },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: {
    command: `rm -rf .pglite-e2e && ${cert} && next build && NODE_ENV=production node e2e/https.mjs`,
    url: "https://localhost:3100/api/health",
    ignoreHTTPSErrors: true,
    timeout: 240_000,
    // An empty DATABASE_URL wins over .env files, which Next.js would otherwise load (even production ones).
    env: { LOCAL_DB: ".pglite-e2e", SECRET_KEY: "e2e", DATABASE_URL: process.env.E2E_DATABASE_URL ?? "" },
  },
})
