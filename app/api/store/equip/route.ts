import { body, route, userId } from "@/server/http"
import { equip } from "@/server/store"

export const POST = route(async req => equip(await userId(req), (await body<{ key: string }>(req)).key))
