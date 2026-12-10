import { jwtVerify, SignJWT } from "jose"

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

export const fail = (status: number, message: string): never => { throw new HttpError(status, message) }

// Wraps a route: JSON out, HttpErrors become their status, anything else a 500.
export function route(fn: (req: Request) => Promise<unknown>) {
  return async (req: Request) => {
    try {
      return Response.json(await fn(req))
    } catch (e) {
      if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status })
      console.error(e)
      return Response.json({ error: "Server error" }, { status: 500 })
    }
  }
}

const dev = process.env.NODE_ENV !== "production"
const key = () => new TextEncoder().encode(process.env.SECRET_KEY || (dev ? "dev-only" : fail(500, "SECRET_KEY is not set")))

export const signToken = (userId: number) =>
  new SignJWT().setProtectedHeader({ alg: "HS256" }).setSubject(String(userId)).setExpirationTime("30d").sign(key())

export async function userId(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? fail(401, "Sign in first")
  try {
    const { payload } = await jwtVerify(token, key())
    const id = Number(payload.sub)
    if (Number.isInteger(id)) return id
  } catch {}
  return fail(401, "Session expired, sign in again")
}

export async function body<T>(req: Request): Promise<T> {
  return req.json().catch(() => fail(400, "Expected a JSON body"))
}
