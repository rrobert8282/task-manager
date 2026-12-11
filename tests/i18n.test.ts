import { expect, it } from "vitest"
import { ApiError } from "@/client/api"
import { LANGS, problem } from "@/client/i18n"
import en from "@/client/i18n/en"
import { CATALOG } from "@/shared/catalog"

// The same shape as English, all the way down: strings stay strings, functions functions.
function shape(value: unknown): unknown {
  if (typeof value === "function") return `fn/${value.length}`
  if (Array.isArray(value)) return value.map(shape)
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]))
  return typeof value
}

it.each(Object.keys(LANGS))("%s has every key English has, all filled in", lang => {
  const dict = LANGS[lang as keyof typeof LANGS]
  expect(shape(dict)).toEqual(shape(en))
  const text = JSON.stringify(dict, (_, v) => (typeof v === "function" ? v(1, "x") : v))
  expect(text).not.toMatch(/""(?!,"|\])/) // no empty strings, except the first label of each list
})

it.each(Object.keys(LANGS))("%s names every store item", lang => {
  for (const { key } of CATALOG) expect(LANGS[lang as keyof typeof LANGS].items[key]).toBeTruthy()
})

it("says what went wrong in the user's language", () => {
  expect(problem(LANGS.es, new ApiError(400, "email_taken"))).toBe("ese correo ya está registrado")
  expect(problem(LANGS.en, new ApiError(500, "something new"))).toBe(en.errors.server)
  expect(problem(LANGS.en, new TypeError("Failed to fetch"))).toBe(en.errors.offline)
  expect(problem(LANGS.en, new ApiError(400, "constructor"))).toBe(en.errors.server)
})
