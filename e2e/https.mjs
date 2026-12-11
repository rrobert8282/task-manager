// The production build over HTTPS, with the throwaway self-signed certificate playwright.config.ts makes.
import { readFileSync } from "node:fs"
import { createServer } from "node:https"
import next from "next"

const app = next({ dev: false })
const handle = app.getRequestHandler()
await app.prepare()
createServer({ key: readFileSync(".e2e-cert/key.pem"), cert: readFileSync(".e2e-cert/cert.pem") }, handle).listen(3100)
