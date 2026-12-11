import { jwtVerify, SignJWT } from "jose"
import type { ErrorCode } from "@/shared/types"

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

export const fail = (status: number, code: ErrorCode): never => { throw new HttpError(status, code) }

// Wraps a route: JSON out, HttpErrors become their status, anything else a 500.
export function route(fn: (req: Request) => Promise<unknown>) {
  return async (req: Request) => {
    try {
      return Response.json(await fn(req))
    } catch (e) {
      if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status })
      console.error(e)
      return Response.json({ error: "server" satisfies ErrorCode }, { status: 500 })
    }
  }
}

const dev = process.env.NODE_ENV !== "production"
const key = () => new TextEncoder().encode(process.env.SECRET_KEY || (dev ? "dev-only" : fail(500, "server")))

export const signToken = (userId: number) =>
  new SignJWT().setProtectedHeader({ alg: "HS256" }).setSubject(String(userId)).setExpirationTime("30d").sign(key())

export async function userId(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? fail(401, "signed_out")
  try {
    const { payload } = await jwtVerify(token, key())
    const id = Number(payload.sub)
    if (Number.isInteger(id)) return id
  } catch {}
  return fail(401, "session_expired")
}

export async function body<T>(req: Request): Promise<T> {
  return req.json().catch(() => fail(400, "bad_request"))
}
