import { PGlite } from "@electric-sql/pglite"
import { setRunner } from "@/server/db"
import { migrate, pgliteRunner } from "@/server/local-db"

export const PASSWORD = "orbit kettle mango 42"

// A fresh in-memory database behind the API.
export async function setUpApi() {
  process.env.SECRET_KEY = "test"
  const pg = new PGlite()
  await migrate(pg)
  setRunner(pgliteRunner(pg))
  return pg
}

export const post = (handler: (r: Request) => Promise<Response>, body: unknown, token?: string) =>
  handler(new Request("http://x/api", {
    method: "POST", body: JSON.stringify(body),
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })).then(async r => ({ status: r.status, data: await r.json() }))
