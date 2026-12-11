// Web builds call their own origin; the Android build is given the deployed URL.
const BASE = process.env.NEXT_PUBLIC_API_URL ?? ""
const TIMEOUT = 8000

let token: string | null = null
export const setToken = (t: string | null) => { token = t }

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

export async function api<T>(path: string, body?: unknown, method = body === undefined ? "GET" : "POST"): Promise<T> {
  const res = await fetch(`${BASE}/api${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(res.status, data.error ?? "server") // an ErrorCode (shared/types.ts)
  return data
}
