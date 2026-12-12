import { deleteAccount } from "@/server/auth"
import { body, route, userId } from "@/server/http"

export const DELETE = route(async req =>
  deleteAccount(await userId(req), (await body<{ confirm: string }>(req)).confirm))
