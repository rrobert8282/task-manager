import { one, sql } from "@/server/db"
import { body, fail, route, userId } from "@/server/http"

export const POST = route(async req => {
  const me = await userId(req)
  const { code } = await body<{ code: string }>(req)
  const [linked] = await one(sql`
    WITH invite AS (
      UPDATE buddy_invite SET used = true
      WHERE code = ${code?.trim()} AND NOT used AND sender_id <> ${me}
        AND buddy_of(sender_id) IS NULL AND buddy_of(${me}) IS NULL
      RETURNING sender_id
    )
    INSERT INTO buddy_link (user_a_id, user_b_id) SELECT sender_id, ${me} FROM invite RETURNING id`)
  return linked ? { ok: true } : fail(400, "Invalid code, or one of you already has a buddy")
})
