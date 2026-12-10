import { one, sql } from "@/server/db"
import { body, fail, route, userId } from "@/server/http"

// Comments on a task you can see: your own, or your buddy's non-private ones.
// Only the buddy writes them. ?task= is the task's client id.
const task = (req: Request) => new URL(req.url).searchParams.get("task") ?? fail(400, "Missing ?task=")

export const GET = route(async req => {
  const me = await userId(req)
  return one(sql`
    SELECT c.id, c.emoji, c.text, c.created_at FROM task_comment c JOIN tasks t ON t.id = c.task_id
    WHERE t.client_id = ${task(req)}
      AND (t.user_id = ${me} OR (t.user_id = buddy_of(${me}) AND NOT t.is_private))
    ORDER BY c.id`)
})

export const POST = route(async req => {
  const me = await userId(req)
  const { emoji, text } = await body<{ emoji?: string; text?: string }>(req)
  if (!emoji && !text?.trim()) fail(400, "Empty comment")
  const [added] = await one(sql`
    INSERT INTO task_comment (task_id, author_id, emoji, text)
    SELECT id, ${me}, ${emoji?.slice(0, 8) ?? null}, ${text?.trim().slice(0, 200) || null} FROM tasks
    WHERE client_id = ${task(req)} AND user_id = buddy_of(${me}) AND NOT is_private
    RETURNING id`)
  return added ?? fail(403, "You can only comment on your buddy's tasks")
})
