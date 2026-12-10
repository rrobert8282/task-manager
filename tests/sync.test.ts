import { PGlite } from "@electric-sql/pglite"
import { readFileSync, readdirSync } from "node:fs"
import { beforeAll, describe, expect, it } from "vitest"
import { one, setRunner, sql } from "@/server/db"
import { buy, equip } from "@/server/store"
import { sync } from "@/server/sync"
import type { NewTask } from "@/shared/types"

const pg = new PGlite()
let alice: number, bob: number

beforeAll(async () => {
  const dir = new URL("../db/migrations/", import.meta.url)
  for (const name of readdirSync(dir).sort()) await pg.exec(readFileSync(new URL(name, dir), "utf8"))
  setRunner(queries => pg.transaction(async tx => {
    const out = []
    for (const q of queries) out.push((await tx.query(q.text, q.params)).rows as any[])
    return out
  }))
  const users = await one(sql`INSERT INTO users (email, username) VALUES ('a@x', 'alice'), ('b@x', 'bob') RETURNING id`)
  ;[alice, bob] = users.map(u => u.id)
  await one(sql`INSERT INTO app_state (user_id) VALUES (${alice}), (${bob})`)
})

const task = (id: string, extra: Partial<NewTask> = {}): NewTask => ({
  id, title: id, description: "", task_type: "daily", repeats: false, due_date: null,
  is_private: false, is_shared: false, ...extra,
})
const day1 = "2026-12-01", day2 = "2026-12-02"
const coins = async (me: number) => (await sync(me, day1, []))!.state.coins

describe("sync", () => {
  it("creates a task once, however often the op is replayed", async () => {
    const op = { kind: "create", task: task("t1") } as const
    await sync(alice, day1, [op])
    const snap = await sync(alice, day1, [op, op])
    expect(snap!.tasks.filter(t => t.id === "t1")).toHaveLength(1)
  })

  it("pays coins once per period, not for re-checking", async () => {
    const start = await coins(alice)
    await sync(alice, day1, [{ kind: "done", id: "t1", done: true, date: day1 }])
    await sync(alice, day1, [{ kind: "done", id: "t1", done: false, date: day1 }])
    await sync(alice, day1, [{ kind: "done", id: "t1", done: true, date: day1 }])
    expect(await coins(alice)).toBe(start + 10)
  })

  it("resets a repeating daily task the next day and pays again", async () => {
    await sync(alice, day1, [{ kind: "create", task: task("r1", { repeats: true }) }, { kind: "done", id: "r1", done: true, date: day1 }])
    const start = await coins(alice)
    const next = await sync(alice, day2, [])
    expect(next!.tasks.find(t => t.id === "r1")!.done).toBe(false)
    await sync(alice, day2, [{ kind: "done", id: "r1", done: true, date: day2 }])
    expect(await coins(alice)).toBe(start + 10)
  })

  it("treats deleting a missing task as done, and ignores bad ops", async () => {
    const snap = await sync(alice, day1, [{ kind: "delete", id: "nope" }, { kind: "create", task: task("") }, { kind: "bogus" } as any])
    expect(snap).not.toBeNull()
  })

  it("shares tasks with a buddy, hides private ones, and limits who can delete", async () => {
    await one(sql`INSERT INTO buddy_link (user_a_id, user_b_id) VALUES (${alice}, ${bob})`)
    await sync(alice, day1, [
      { kind: "create", task: task("shared", { is_shared: true }) },
      { kind: "create", task: task("secret", { is_private: true }) },
    ])
    const seen = await sync(bob, day1, [{ kind: "delete", id: "t1" }, { kind: "delete", id: "shared" }])
    const ids = seen!.tasks.map(t => t.id)
    expect(seen!.buddy?.username).toBe("alice")
    expect(ids).toContain("t1") // not shared: bob can see it but not delete it
    expect(ids).not.toContain("shared")
    expect(ids).not.toContain("secret")
  })
})

describe("store", () => {
  it("buys with enough coins, equips only what is owned", async () => {
    await expect(equip(bob, "synth")).rejects.toThrow("Buy it first")
    await one(sql`UPDATE app_state SET coins = 130 WHERE user_id = ${bob}`)
    const state = await buy(bob, "synth")
    expect(state.coins).toBe(10)
    expect((await equip(bob, "synth")).equipped.palette).toBe("synth")
    await expect(buy(bob, "crt")).rejects.toThrow("Not enough coins")
    expect((await equip(bob, "amber")).equipped.palette).toBe("amber")
  })
})
