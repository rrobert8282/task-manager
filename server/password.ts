import bcrypt from "bcryptjs"
import { createHash } from "node:crypto"
import { fail } from "./http"

// Only the first 5 characters of the hash are sent. If the service is down, the password passes.
async function leaked(password: string) {
  const hash = createHash("sha1").update(password).digest("hex").toUpperCase()
  try {
    const res = await fetch(`https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`, { signal: AbortSignal.timeout(2000) })
    return res.ok && (await res.text()).includes(hash.slice(5))
  } catch {
    return false
  }
}

// Checks a new password and returns its hash.
export async function hashPassword(password: string, username: string, email: string) {
  // bcrypt ignores everything after 72 bytes
  if (typeof password !== "string" || password.length < 12 || bcrypt.truncates(password)) fail(400, "password_length")
  const names = [username, email.split("@")[0]].map(name => name.toLowerCase())
  if (names.some(name => name.length > 3 && password.toLowerCase().includes(name))) fail(400, "password_personal")
  if (await leaked(password)) fail(400, "password_leaked")
  return bcrypt.hash(password, 12)
}

export const matches = (password: string, hash: string | null) =>
  hash !== null && typeof password === "string" && bcrypt.compare(password, hash)
