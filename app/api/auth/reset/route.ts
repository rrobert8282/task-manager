import { reset } from "@/server/auth"
import { body, route } from "@/server/http"

export const POST = route(async req => {
  const { token, password } = await body<{ token: string; password: string }>(req)
  return reset(token, password)
})
