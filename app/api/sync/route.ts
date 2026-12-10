import { body, fail, route, signToken, userId } from "@/server/http"
import { sync } from "@/server/sync"
import type { Op } from "@/shared/types"

export const POST = route(async req => {
  const me = await userId(req)
  const { today, ops } = await body<{ today: string; ops: Op[] }>(req)
  const snapshot = await sync(me, today, Array.isArray(ops) ? ops.slice(0, 500) : [])
  if (!snapshot) fail(401, "Account not found")
  return { ...snapshot, token: await signToken(me) }
})
