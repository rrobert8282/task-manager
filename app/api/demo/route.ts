import { createDemo } from "@/server/demo"
import { body, route } from "@/server/http"

export const POST = route(async req => {
  const { lang, today } = await body<{ lang: string; today: string }>(req)
  return createDemo(lang, today)
})
