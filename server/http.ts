import { jwtVerify, SignJWT } from "jose"
import type { ErrorCode } from "@/shared/types"
import { one, sql } from "./db"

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

// Tokens carry the user's token_version: raising it in the database signs out every device.
type SignedIn = { id: number; token_version: number }

export const signToken = ({ id, token_version }: SignedIn) =>
  new SignJWT({ v: token_version }).setProtectedHeader({ alg: "HS256" }).setSubject(String(id)).setExpirationTime("30d").sign(key())

export async function signedIn(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? fail(401, "signed_out")
  const { payload } = await jwtVerify(token, key()).catch(() => fail(401, "session_expired"))
  const [user] = await one(sql`
    SELECT id, token_version FROM users
    WHERE id = ${Number(payload.sub) || 0} AND token_version = ${payload.v ?? 0}`) // tokens from before v count as 0
  return (user ?? fail(401, "session_expired")) as SignedIn
}

export const userId = async (req: Request) => (await signedIn(req)).id

export async function body<T>(req: Request): Promise<T> {
  return req.json().catch(() => fail(400, "bad_request"))
}
