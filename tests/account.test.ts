import type { PGlite } from "@electric-sql/pglite"
import { createHash } from "node:crypto"
import { SignJWT } from "jose"
import { beforeEach, expect, it, vi } from "vitest"
import * as account from "@/app/api/account/route"
import * as forgot from "@/app/api/auth/forgot/route"
import * as google from "@/app/api/auth/google/route"
import * as login from "@/app/api/auth/login/route"
import * as register from "@/app/api/auth/register/route"
import * as reset from "@/app/api/auth/reset/route"
import * as sync from "@/app/api/sync/route"
import { sendMail } from "@/server/mail"
import { PASSWORD, post, setUpApi } from "./helpers"

const googleKey = vi.hoisted(() => new Uint8Array(32))
vi.mock("jose", async original => ({ ...await original<object>(), createRemoteJWKSet: () => googleKey }))
vi.mock("@/server/mail", () => ({ sendMail: vi.fn() }))

const NEW_PASSWORD = "velvet tractor pond 7"
const LEAKED = "leaked password 1"
const sha1 = (text: string) => createHash("sha1").update(text).digest("hex").toUpperCase()

let pg: PGlite
beforeEach(async () => {
  pg = await setUpApi()
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = "client"
  vi.mocked(sendMail).mockClear()
  vi.stubGlobal("fetch", async () => new Response(`${sha1(LEAKED).slice(5)}:3`))
})

const signUp = async (username: string, password = PASSWORD) =>
  post(register.POST, { email: `${username}@x.io`, password, username })
const signIn = (username: string, password: string) => post(login.POST, { email: `${username}@x.io`, password })
const syncStatus = async (token: string) => (await post(sync.POST, { ops: [] }, token)).status
const count = async (table: string) => (await pg.query<{ n: number }>(`SELECT count(*)::int AS n FROM ${table}`)).rows[0].n

const signInWithGoogle = async (email: string) => post(google.POST, {
  credential: await new SignJWT({ email, email_verified: true, name: "g" }).setProtectedHeader({ alg: "HS256" })
    .setSubject("google-1").setIssuer("accounts.google.com").setAudience("client").setExpirationTime("1h").sign(googleKey),
})

async function askForLink(username: string) {
  await post(forgot.POST, { email: `${username}@x.io` })
  return vi.mocked(sendMail).mock.lastCall![2].match(/#reset=(\S+)/)![1]
}

it.each([
  ["short 1", "password_length"],
  ["x".repeat(73), "password_length"],
  ["my name is Anabel", "password_personal"],
  [LEAKED, "password_leaked"],
])("refuses the password %j", async (password, error) => {
  expect(await signUp("anabel", password)).toEqual({ status: 400, data: { error } })
})

it("accepts a password when the leak service is down", async () => {
  vi.stubGlobal("fetch", async () => { throw new TypeError("down") })
  expect((await signUp("ana", LEAKED)).status).toBe(200)
})

it("resets a password once, and signs out every device", async () => {
  const { data: old } = await signUp("ana")
  const token = await askForLink("ana")

  expect((await post(reset.POST, { token, password: "short" })).data.error).toBe("password_length") // the link still works
  const { data } = await post(reset.POST, { token, password: NEW_PASSWORD })
  expect(await syncStatus(data.token)).toBe(200)
  expect(await syncStatus(old.token)).toBe(401)
  expect((await signIn("ana", PASSWORD)).status).toBe(401)
  expect((await signIn("ana", NEW_PASSWORD)).status).toBe(200)

  expect((await post(reset.POST, { token, password: PASSWORD })).data.error).toBe("reset_invalid")
})

it("refuses an expired or made-up reset link", async () => {
  await signUp("ana")
  const token = await askForLink("ana")
  await pg.query("UPDATE password_reset SET created_at = now() - interval '31 minutes'")
  expect((await post(reset.POST, { token, password: NEW_PASSWORD })).data.error).toBe("reset_invalid")
  expect((await post(reset.POST, { password: NEW_PASSWORD })).data.error).toBe("reset_invalid")
})

it("emails one link at a time, and answers the same for unknown accounts", async () => {
  await signUp("ana")
  const known = await post(forgot.POST, { email: "ana@x.io" })
  await post(forgot.POST, { email: "ana@x.io" })
  expect(sendMail).toHaveBeenCalledTimes(1)
  expect(await post(forgot.POST, { email: "nobody@x.io" })).toEqual(known)
  expect(sendMail).toHaveBeenCalledTimes(1)
})

it("deletes the account and only what belongs to it", async () => {
  const { data: ana } = await signUp("ana")
  const { data: bob } = await signUp("bob")
  await pg.query("INSERT INTO buddy_link (user_a_id, user_b_id) VALUES ($1, $2)", [ana.user.id, bob.user.id])
  await pg.query("INSERT INTO buddy_invite (code, sender_id) VALUES ('c', $1)", [ana.user.id])
  await pg.query("INSERT INTO purchases (user_id, item_key) VALUES ($1, 'ice')", [ana.user.id])
  for (const [owner, author] of [[ana, bob], [bob, ana]])
    await pg.query(`WITH t AS (INSERT INTO tasks (client_id, title, task_type, user_id) VALUES ('t', 't', 'daily', $1) RETURNING id)
      INSERT INTO task_comment (task_id, author_id, text) SELECT id, $2, 'hi' FROM t`, [owner.user.id, author.user.id])

  expect(await post(account.DELETE, { confirm: "wrong" }, ana.token)).toEqual({ status: 403, data: { error: "bad_confirm" } })
  expect((await post(account.DELETE, { confirm: PASSWORD }, ana.token)).status).toBe(200)

  expect(await syncStatus(ana.token)).toBe(401)
  const { data } = await post(sync.POST, { ops: [] }, bob.token)
  expect(data).toMatchObject({ buddy: null, tasks: [{ title: "t" }] })
  expect(await Promise.all(["users", "app_state", "tasks", "task_comment", "buddy_link", "buddy_invite", "purchases"].map(count)))
    .toEqual([1, 1, 1, 0, 0, 0, 0])
})

it("drops the password and sessions of whoever registered an email before its owner links Google", async () => {
  const { data: stranger } = await signUp("ana")
  const { data: owner } = await signInWithGoogle("ana@x.io")
  expect(owner.user).toMatchObject({ id: stranger.user.id, has_password: false })
  expect(await syncStatus(stranger.token)).toBe(401)
  expect((await signIn("ana", PASSWORD)).status).toBe(401)

  await signInWithGoogle("ana@x.io") // signing in again leaves other sessions alone
  expect(await syncStatus(owner.token)).toBe(200)
  expect((await post(account.DELETE, { confirm: "ana@x.io" }, owner.token)).status).toBe(200) // no password: the email confirms
})
