import bcrypt from "bcryptjs"
import { createRemoteJWKSet, jwtVerify } from "jose"
import { all, one, sql, type Row } from "./db"
import { fail, signToken } from "./http"

const session = async (user: Row) => ({ token: await signToken(user.id), user })

const newUser = (email: string, username: string, hash: string | null, googleSub: string | null) => all([
  sql`
    WITH u AS (
      INSERT INTO users (email, username, hashed_password, google_sub)
      VALUES (${email}, ${username}, ${hash}, ${googleSub})
      RETURNING id, username, email
    ), s AS (INSERT INTO app_state (user_id) SELECT id FROM u)
    SELECT * FROM u`,
]).then(([[user]]) => user)

export async function register(email: string, password: string, username: string) {
  if (!email?.includes("@") || !username?.trim() || !password || password.length < 6)
    fail(400, "Need an email, a username and a password of 6+ characters")
  const [taken] = await one(sql`SELECT 1 FROM users WHERE email = ${email}`)
  if (taken) fail(400, "Email already registered")
  return session(await newUser(email, username.trim(), await bcrypt.hash(password, 12), null))
}

export async function login(email: string, password: string) {
  const [user] = await one(sql`SELECT id, username, email, hashed_password FROM users WHERE email = ${email}`)
  if (!user?.hashed_password || !(await bcrypt.compare(password ?? "", user.hashed_password)))
    fail(401, "Invalid email or password")
  const { hashed_password, ...rest } = user
  return session(rest)
}

const googleKeys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"))

// Same rules as before: match by Google account, else link a verified email, else create.
export async function google(credential: string) {
  const audience = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || fail(500, "Google sign-in is not configured")
  const { payload } = await jwtVerify(credential, googleKeys, {
    audience, issuer: ["https://accounts.google.com", "accounts.google.com"],
  }).catch(() => fail(401, "Invalid Google credential"))
  const { sub, email, email_verified, name } = payload as Record<string, any>

  const [linked] = await one(sql`
    UPDATE users SET google_sub = ${sub}
    WHERE google_sub = ${sub} OR (google_sub IS NULL AND email = ${email} AND ${email_verified === true})
    RETURNING id, username, email`)
  if (linked) return session(linked)
  if (!email) fail(400, "Google account has no email")
  return session(await newUser(email, name || email.split("@")[0], null, sub))
}
