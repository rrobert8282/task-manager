import { beforeAll, expect, it, vi } from "vitest"
import * as login from "@/app/api/auth/login/route"
import * as register from "@/app/api/auth/register/route"
import * as sync from "@/app/api/sync/route"
import { PASSWORD, post, setUpApi } from "./helpers"

beforeAll(async () => {
  await setUpApi()
  vi.stubGlobal("fetch", async () => new Response("")) // the leaked password service
})

it("registers, signs in, and syncs with the token", async () => {
  const reg = await post(register.POST, { email: "a@x.io", password: PASSWORD, username: "ana" })
  expect(reg.status).toBe(200)
  expect(await post(login.POST, { email: "a@x.io", password: "wrong" })).toEqual({ status: 401, data: { error: "bad_login" } })
  const { data } = await post(login.POST, { email: "a@x.io", password: PASSWORD })
  const res = await post(sync.POST, { today: "2026-12-01", ops: [] }, data.token)
  expect(res.data).toMatchObject({ user: { username: "ana" }, buddy: null, tasks: [], state: { coins: 100, owned: [] } })
  expect(res.data.token).toBeTruthy()
})

it("rejects a missing or old-style token", async () => {
  expect((await post(sync.POST, { ops: [] })).status).toBe(401)
  expect((await post(sync.POST, { ops: [] }, "not-a-jwt")).status).toBe(401)
})
