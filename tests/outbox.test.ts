import { describe, expect, it } from "vitest"
import { view } from "@/client/outbox"
import type { NewTask, Op, Task } from "@/shared/types"

const base: NewTask = { id: "a", title: "a", description: "", task_type: "daily", repeats: false, due_date: null, is_private: false, is_shared: false }
const saved: Task = { ...base, id: "s", owner: 1, done: false, last_completed: null }

describe("view", () => {
  it("shows unsent tasks as pending and applies later ops to them", () => {
    const ops: Op[] = [{ kind: "create", task: base }, { kind: "done", id: "a", done: true, date: "2026-12-01" }]
    const [, a] = view([saved], ops, 1)
    expect(a).toMatchObject({ id: "a", pending: true, done: true, last_completed: "2026-12-01" })
  })

  it("a task created and deleted offline is simply gone", () => {
    expect(view([], [{ kind: "create", task: base }, { kind: "delete", id: "a" }], 1)).toEqual([])
  })

  it("shows an unsent description edit", () => {
    expect(view([saved], [{ kind: "edit", id: "s", description: "new" }], 1)[0].description).toBe("new")
  })

  it("an op the server already applied changes nothing", () => {
    expect(view([saved], [{ kind: "create", task: { ...base, id: "s" } }], 1)).toEqual([saved])
  })
})
