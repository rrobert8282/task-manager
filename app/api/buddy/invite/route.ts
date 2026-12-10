import { randomBytes } from "node:crypto"
import { all, sql } from "@/server/db"
import { fail, route, userId } from "@/server/http"

// A new code replaces any unused one.
export const POST = route(async req => {
  const me = await userId(req)
  const code = randomBytes(6).toString("base64url")
  const [, [created]] = await all([
    sql`DELETE FROM buddy_invite WHERE sender_id = ${me} AND NOT used`,
    sql`INSERT INTO buddy_invite (code, sender_id) SELECT ${code}, ${me} WHERE buddy_of(${me}) IS NULL RETURNING code`,
  ])
  return created ?? fail(400, "You already have a buddy")
})
