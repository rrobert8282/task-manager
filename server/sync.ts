import type { Op, Snapshot } from "@/shared/types"
import { all, sql } from "./db"

// One sync = one round trip: apply the client's queued ops, reset repeating
// tasks whose period is over, and read back everything the client shows.

const DATE = /^\d{4}-\d{2}-\d{2}$/
const TYPES = ["daily", "weekly", "date"]
const isId = (id: unknown) => typeof id === "string" && id.length > 0 && id.length <= 64

export function valid(op: Op): boolean {
  if (op?.kind === "create") {
    const t = op.task
    return isId(t?.id) && typeof t.title === "string" && t.title.trim().length > 0 && t.title.length <= 200
      && typeof t.description === "string" && t.description.length <= 1000 && TYPES.includes(t.task_type)
      && (t.due_date === null || DATE.test(t.due_date))
      && typeof t.repeats === "boolean" && typeof t.is_private === "boolean" && typeof t.is_shared === "boolean"
  }
  if (op?.kind === "done") return isId(op.id) && typeof op.done === "boolean" && DATE.test(op.date)
  if (op?.kind === "edit") return isId(op.id) && typeof op.description === "string" && op.description.length <= 1000
  if (op?.kind === "delete") return isId(op.id)
  return false
}

function apply(me: number, op: Op) {
  switch (op.kind) {
    case "create": {
      const t = op.task
      return sql`
        INSERT INTO tasks (client_id, user_id, title, description, task_type, repeats, due_date, is_private, is_shared)
        VALUES (${t.id}, ${me}, ${t.title.trim()}, ${t.description}, ${t.task_type}::tasktype, ${t.repeats}, ${t.due_date}::date, ${t.is_private}, ${t.is_shared})
        ON CONFLICT (user_id, client_id) DO NOTHING`
    }
    case "done":
      // 10 coins the first time a task is done in its period; un-checking and re-checking pays nothing.
      return sql`
        WITH task AS (
          SELECT id, done, repeats, task_type, last_completed FROM tasks
          WHERE client_id = ${op.id} AND (user_id = ${me} OR (user_id = buddy_of(${me}) AND is_shared))
        ), changed AS (
          UPDATE tasks SET done = ${op.done},
            last_completed = CASE WHEN ${op.done} THEN ${op.date}::date ELSE tasks.last_completed END
          FROM task WHERE tasks.id = task.id
          RETURNING task.*
        )
        UPDATE app_state SET coins = coins + 10
        WHERE user_id = ${me} AND EXISTS (
          SELECT 1 FROM changed WHERE ${op.done} AND NOT done AND (last_completed IS NULL OR (repeats AND (
            (task_type = 'daily' AND last_completed < ${op.date}::date) OR
            (task_type = 'weekly' AND last_completed <= ${op.date}::date - 7)))))`
    case "edit":
      return sql`
        UPDATE tasks SET description = ${op.description}
        WHERE client_id = ${op.id} AND (user_id = ${me} OR (user_id = buddy_of(${me}) AND is_shared))`
    case "delete":
      return sql`
        DELETE FROM tasks
        WHERE client_id = ${op.id} AND (user_id = ${me} OR (user_id = buddy_of(${me}) AND is_shared))`
  }
}

export const stateQuery = (me: number) => sql`
  SELECT coins, equipped_json AS equipped,
    coalesce((SELECT array_agg(item_key) FROM purchases WHERE user_id = ${me}), '{}') AS owned
  FROM app_state WHERE user_id = ${me}`

export async function sync(me: number, today: string, ops: Op[]): Promise<Snapshot | null> {
  if (!DATE.test(today)) today = new Date().toISOString().slice(0, 10)
  const results = await all([
    ...ops.filter(valid).map(op => apply(me, op)),
    sql`
      UPDATE tasks SET done = false
      WHERE user_id IN (${me}, buddy_of(${me})) AND repeats AND done AND (
        (task_type = 'daily' AND last_completed < ${today}::date) OR
        (task_type = 'weekly' AND last_completed <= ${today}::date - 7))`,
    sql`SELECT id, username, email, hashed_password IS NOT NULL AS has_password FROM users WHERE id = ${me}`,
    sql`SELECT id, username FROM users WHERE id = buddy_of(${me})`,
    sql`
      SELECT client_id AS id, user_id AS owner, title, coalesce(description, '') AS description,
        task_type::text AS task_type, repeats, due_date::text AS due_date, is_private, is_shared,
        done, last_completed::text AS last_completed
      FROM tasks
      WHERE user_id = ${me} OR (user_id = buddy_of(${me}) AND (is_shared OR NOT is_private))
      ORDER BY id`,
    stateQuery(me),
  ])
  const [[user], [buddy], tasks, [state]] = results.slice(-4)
  if (!user) return null
  return { user, buddy: buddy ?? null, tasks, state } as Snapshot
}
