import { forgot } from "@/server/auth"
import { body, route } from "@/server/http"

export const POST = route(async req => forgot((await body<{ email: string }>(req)).email))
