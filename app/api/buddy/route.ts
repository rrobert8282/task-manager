import { one, sql } from "@/server/db"
import { route, userId } from "@/server/http"

export const DELETE = route(async req => {
  const me = await userId(req)
  await one(sql`DELETE FROM buddy_link WHERE ${me} IN (user_a_id, user_b_id)`)
  return { ok: true }
})
