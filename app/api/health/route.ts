import { one, sql } from "@/server/db"
import { route } from "@/server/http"

export const GET = route(async () => {
  await one(sql`SELECT 1`)
  return { ok: true }
})
