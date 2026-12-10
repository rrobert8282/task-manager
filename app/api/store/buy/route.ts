import { body, route, userId } from "@/server/http"
import { buy } from "@/server/store"

export const POST = route(async req => buy(await userId(req), (await body<{ key: string }>(req)).key))
