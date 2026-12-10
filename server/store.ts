import { item } from "@/shared/catalog"
import type { State } from "@/shared/types"
import { all, sql } from "./db"
import { fail } from "./http"
import { stateQuery } from "./sync"

export async function buy(me: number, key: string): Promise<State> {
  const it = item(key) ?? fail(404, "No such item")
  const [, [state]] = await all([
    sql`
      WITH paid AS (
        UPDATE app_state SET coins = coins - ${it.cost}
        WHERE user_id = ${me} AND coins >= ${it.cost}
          AND NOT EXISTS (SELECT 1 FROM purchases WHERE user_id = ${me} AND item_key = ${key})
        RETURNING user_id
      )
      INSERT INTO purchases (user_id, item_key) SELECT user_id, ${key} FROM paid`,
    stateQuery(me),
  ])
  if (it.cost > 0 && !state.owned.includes(key)) fail(400, "Not enough coins")
  return state as State
}

export async function equip(me: number, key: string): Promise<State> {
  const it = item(key) ?? fail(404, "No such item")
  const [, [state]] = await all([
    sql`
      UPDATE app_state SET equipped_json = equipped_json || jsonb_build_object(${it.kind}::text, ${key}::text)
      WHERE user_id = ${me} AND (${it.cost === 0}
        OR EXISTS (SELECT 1 FROM purchases WHERE user_id = ${me} AND item_key = ${key}))`,
    stateQuery(me),
  ])
  if (state.equipped[it.kind] !== key) fail(403, "Buy it first")
  return state as State
}
