import { PGlite } from "@electric-sql/pglite"
import { readFileSync, readdirSync } from "node:fs"
import { beforeAll, expect, it } from "vitest"
import { setRunner } from "@/server/db"
import * as login from "@/app/api/auth/login/route"
import * as register from "@/app/api/auth/register/route"
import * as sync from "@/app/api/sync/route"

beforeAll(async () => {
  process.env.SECRET_KEY = "test"
  const pg = new PGlite()
  const dir = new URL("../db/migrations/", import.meta.url)
  for (const name of readdirSync(dir).sort()) await pg.exec(readFileSync(new URL(name, dir), "utf8"))
  setRunner(queries => pg.transaction(async tx => {
    const out = []
    for (const q of queries) out.push((await tx.query(q.text, q.params)).rows as any[])
    return out
  }))
})

const post = (handler: (r: Request) => Promise<Response>, body: unknown, token?: string) =>
  handler(new Request("http://x/api", {
    method: "POST", body: JSON.stringify(body),
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })).then(async r => ({ status: r.status, data: await r.json() }))

it("registers, signs in, and syncs with the token", async () => {
  const reg = await post(register.POST, { email: "a@x.io", password: "secret1", username: "ana" })
  expect(reg.status).toBe(200)
  expect((await post(login.POST, { email: "a@x.io", password: "wrong" })).status).toBe(401)
  const { data } = await post(login.POST, { email: "a@x.io", password: "secret1" })
  const res = await post(sync.POST, { today: "2026-12-01", ops: [] }, data.token)
  expect(res.data).toMatchObject({ user: { username: "ana" }, buddy: null, tasks: [], state: { coins: 100, owned: [] } })
  expect(res.data.token).toBeTruthy()
})

it("rejects a missing or old-style token", async () => {
  expect((await post(sync.POST, { ops: [] })).status).toBe(401)
  expect((await post(sync.POST, { ops: [] }, "not-a-jwt")).status).toBe(401)
})
