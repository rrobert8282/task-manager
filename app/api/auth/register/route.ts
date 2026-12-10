import { register } from "@/server/auth"
import { body, route } from "@/server/http"

export const POST = route(async req => {
  const { email, password, username } = await body<{ email: string; password: string; username: string }>(req)
  return register(email, password, username)
})
