import { login } from "@/server/auth"
import { body, route } from "@/server/http"

export const POST = route(async req => {
  const { email, password } = await body<{ email: string; password: string }>(req)
  return login(email, password)
})
