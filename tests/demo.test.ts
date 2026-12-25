import { PGlite } from "@electric-sql/pglite"
import { beforeAll, expect, it } from "vitest"
import { setRunner } from "@/server/db"
import { migrate, pgliteRunner } from "@/server/local-db"
import * as demo from "@/app/api/demo/route"
import * as sync from "@/app/api/sync/route"
import * as register from "@/app/api/auth/register/route"
import * as comments from "@/app/api/comments/route"
import { createDemo } from "@/server/demo"

beforeAll(async () => {
  process.env.SECRET_KEY = "test"
  process.env.NEXT_PUBLIC_DEMO = "1"
  const pg = new PGlite()
  await migrate(pg)
  setRunner(pgliteRunner(pg))
})

const post = (handler: (r: Request) => Promise<Response>, body: unknown, token?: string) =>
  handler(new Request("http://x/api", {
    method: "POST", body: JSON.stringify(body),
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })).then(async r => ({ status: r.status, data: await r.json() }))

const get = (handler: (r: Request) => Promise<Response>, url: string, token: string) =>
  handler(new Request(url, {
    headers: { Authorization: `Bearer ${token}` },
  })).then(async r => ({ status: r.status, data: await r.json() }))

it("creates a demo user with token", async () => {
  const res = await post(demo.POST, { lang: "en", today: "2026-12-01" })
  expect(res.status).toBe(200)
  expect(res.data.user.username).toBe("guest")
  expect(res.data.token).toBeTruthy()
})

it("syncs demo tasks and buddy", async () => {
  const { data: demoData } = await post(demo.POST, { lang: "en", today: "2026-12-01" })
  const res = await post(sync.POST, { today: "2026-12-01", ops: [] }, demoData.token)
  expect(res.data.buddy.username).toBe("kai")
  expect(res.data.tasks.length).toBe(9)
  expect(res.data.state.coins).toBe(150)
})

it("sets due dates correctly", async () => {
  const { data: demoData } = await post(demo.POST, { lang: "en", today: "2026-12-01" })
  const res = await post(sync.POST, { today: "2026-12-01", ops: [] }, demoData.token)
  const task = res.data.tasks.find((t: any) => t.title === "Send the invoice")
  expect(task.due_date).toBe("2026-12-03")
})

it("creates a spanish demo user", async () => {
  const { data: demoData } = await post(demo.POST, { lang: "es", today: "2026-12-01" })
  expect(demoData.user.username).toBe("invitado")
  const res = await post(sync.POST, { today: "2026-12-01", ops: [] }, demoData.token)
  expect(res.data.tasks.some((t: any) => t.title === "Leer diez páginas")).toBe(true)
})

it("retrieves buddy notes", async () => {
  const { data: demoData } = await post(demo.POST, { lang: "en", today: "2026-12-01" })
  const syncRes = await post(sync.POST, { today: "2026-12-01", ops: [] }, demoData.token)
  const task = syncRes.data.tasks.find((t: any) => t.title === "Read ten pages")
  const commentsRes = await get(comments.GET, `http://x/api?task=${task.id}`, demoData.token)
  expect(Array.isArray(commentsRes.data)).toBe(true)
  expect(commentsRes.data.length).toBe(1)
  expect(commentsRes.data[0].emoji).toBe("🔥")
  expect(commentsRes.data[0].text).toBe("three days in a row!")
})

it("separates demo visitors", async () => {
  const { data: demo1 } = await post(demo.POST, { lang: "en", today: "2026-12-01" })
  const sync1 = await post(sync.POST, { today: "2026-12-01", ops: [] }, demo1.token)
  const { data: demo2 } = await post(demo.POST, { lang: "en", today: "2026-12-01" })
  const sync2 = await post(sync.POST, { today: "2026-12-01", ops: [] }, demo2.token)

  expect(sync1.data.tasks.length).toBe(9)
  expect(sync2.data.tasks.length).toBe(9)

  const ids1 = new Set(sync1.data.tasks.map((t: any) => t.id))
  const ids2 = new Set(sync2.data.tasks.map((t: any) => t.id))
  for (const id of ids2) {
    expect(ids1.has(id)).toBe(false)
  }
})

it("deletes expired accounts", async () => {
  const old = await createDemo("en", "2026-12-01", Date.now() - 25 * 3600_000)
  await post(demo.POST, { lang: "en", today: "2026-12-01" })
  const res = await post(sync.POST, { today: "2026-12-01", ops: [] }, old.token)
  expect(res.status).toBe(401)
  expect(res.data.error).toBe("session_expired")
})

it("keeps recent accounts", async () => {
  const recent = await createDemo("en", "2026-12-01", Date.now() - 23 * 3600_000)
  await post(demo.POST, { lang: "en", today: "2026-12-01" })
  const res = await post(sync.POST, { today: "2026-12-01", ops: [] }, recent.token)
  expect(res.status).toBe(200)
})

it("refuses registration in demo mode", async () => {
  const res = await post(register.POST, { email: "a@x.io", password: "secret1", username: "ana" })
  expect(res.status).toBe(403)
  expect(res.data.error).toBe("demo_only")
})

it("turns off demo route without flag", async () => {
  process.env.NEXT_PUBLIC_DEMO = ""
  try {
    const res = await post(demo.POST, { lang: "en", today: "2026-12-01" })
    expect(res).toEqual({ status: 404, data: { error: "demo_only" } })
  } finally {
    process.env.NEXT_PUBLIC_DEMO = "1"
  }
})
