import { google } from "@/server/auth"
import { body, route } from "@/server/http"

export const POST = route(async req => google((await body<{ credential: string }>(req)).credential))
