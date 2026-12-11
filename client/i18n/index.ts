import { ApiError } from "../api"
import en, { type Dict } from "./en"
import es from "./es"

// Adding a language: copy en.ts, translate it, and list it here.
export const LANGS = { en, es }
export type Lang = keyof typeof LANGS
export type { Dict }

// What to tell the user about a failed request: the server's error code in their language,
// or "can't reach the server" when no answer came back.
export function problem(t: Dict, e: unknown) {
  const code = e instanceof Error ? e.message : ""
  if (Object.hasOwn(t.errors, code)) return t.errors[code as keyof Dict["errors"]]
  return e instanceof ApiError ? t.errors.server : t.errors.offline
}
