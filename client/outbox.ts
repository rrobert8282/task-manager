import type { Op, Task } from "@/shared/types"

export type ViewTask = Task & { pending?: boolean }

// What the user sees: the last server snapshot with the unsent ops replayed on top.
export function view(tasks: Task[], outbox: Op[], me: number): ViewTask[] {
  let out: ViewTask[] = tasks
  for (const op of outbox) {
    if (op.kind === "create" && !out.some(t => t.id === op.task.id))
      out = [...out, { ...op.task, owner: me, done: false, last_completed: null, pending: true }]
    if (op.kind === "done")
      out = out.map(t => t.id === op.id ? { ...t, done: op.done, last_completed: op.done ? op.date : t.last_completed } : t)
    if (op.kind === "edit")
      out = out.map(t => t.id === op.id ? { ...t, description: op.description } : t)
    if (op.kind === "delete")
      out = out.filter(t => t.id !== op.id)
  }
  return out
}

export const today = () => new Date().toLocaleDateString("en-CA") // YYYY-MM-DD, local
