import { createHash, randomBytes } from "node:crypto"
import { createRemoteJWKSet, jwtVerify } from "jose"
import { all, one, sql, type Row } from "./db"
import { isDemo } from "./demo"
import { fail, signToken } from "./http"
import { sendMail } from "./mail"
import { hashPassword, matches } from "./password"

// Every query that ends in a session returns these columns: id, username, email, hashed_password, token_version.
const session = async ({ id, username, email, hashed_password, token_version }: Row) => ({
  token: await signToken({ id, token_version }),
  user: { id, username, email, has_password: hashed_password !== null },
})

const newUser = (email: string, username: string, hash: string | null, googleSub: string | null) => all([
  sql`
    WITH u AS (
      INSERT INTO users (email, username, hashed_password, google_sub)
      VALUES (${email}, ${username}, ${hash}, ${googleSub})
      RETURNING id, username, email, hashed_password, token_version
    ), s AS (INSERT INTO app_state (user_id) SELECT id FROM u)
    SELECT * FROM u`,
]).then(([[user]]) => user)

export async function register(email: string, password: string, username: string) {
  if (isDemo()) fail(403, "demo_only") // nobody leaves a real email or password in the demo
  if (!email?.includes("@") || !username?.trim()) fail(400, "register_fields")
  const [taken] = await one(sql`SELECT 1 FROM users WHERE email = ${email}`)
  if (taken) fail(400, "email_taken")
  const hash = await hashPassword(password, username.trim(), email)
  return session(await newUser(email, username.trim(), hash, null))
}

export async function login(email: string, password: string) {
  const [user] = await one(sql`
    SELECT id, username, email, hashed_password, token_version FROM users WHERE email = ${email}`)
  if (!user || !(await matches(password, user.hashed_password))) fail(401, "bad_login")
  return session(user)
}

const googleKeys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"))

// Match by Google account, else link a verified email, else create.
// Linking drops the old password and sessions: whoever registered that email never proved it was theirs.
export async function google(credential: string) {
  if (isDemo()) fail(403, "demo_only")
  const audience = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || fail(500, "google_off")
  const { payload } = await jwtVerify(credential, googleKeys, {
    audience, issuer: ["https://accounts.google.com", "accounts.google.com"],
  }).catch(() => fail(401, "google_invalid"))
  const { sub, email, email_verified, name } = payload as Record<string, any>

  const [linked] = await one(sql`
    UPDATE users SET google_sub = ${sub},
      hashed_password = CASE WHEN google_sub IS NULL THEN NULL ELSE hashed_password END,
      token_version = CASE WHEN google_sub IS NULL THEN token_version + 1 ELSE token_version END
    WHERE google_sub = ${sub} OR (google_sub IS NULL AND email = ${email} AND ${email_verified === true})
    RETURNING id, username, email, hashed_password, token_version`)
  if (linked) return session(linked)
  if (!email) fail(400, "google_no_email")
  return session(await newUser(email, name || email.split("@")[0], null, sub))
}

// ── password reset ──────────────────────────────────────────────────────────

// Vercel sets the domain. It is never taken from the request, which could be forged to point the link elsewhere.
const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL
const SITE = domain ? `https://${domain}` : "http://localhost:3000"

const sha256 = (text: string) => createHash("sha256").update(text).digest("hex")

// Emails a link that works once, for 30 minutes. At most one every 2 minutes per user.
// The answer is the same whether or not the account exists.
export async function forgot(email: string) {
  if (isDemo()) fail(403, "demo_only") // demo accounts have no real email
  const token = randomBytes(32).toString("base64url")
  const [created] = await one(sql`
    INSERT INTO password_reset (user_id, token_hash)
    SELECT id, ${sha256(token)} FROM users WHERE email = ${email}
    ON CONFLICT (user_id) DO UPDATE SET token_hash = excluded.token_hash, created_at = now()
      WHERE password_reset.created_at < now() - interval '2 minutes'
    RETURNING user_id`)
  const link = `${SITE}/#reset=${token}`
  if (created) await sendMail(email, "Task Ops: new password / nueva contraseña", [
    `Choose a new password (the link works for 30 minutes):\n${link}`,
    "If you didn't ask for this, ignore this email.",
    `Elige una contraseña nueva (el enlace sirve por 30 minutos):\n${link}`,
    "Si no lo pediste, ignora este correo.",
  ].join("\n\n"))
  return { ok: true }
}

// Also signs out every device.
export async function reset(token: string, password: string) {
  if (isDemo()) fail(403, "demo_only")
  const hash = sha256(String(token))
  const [owner] = await one(sql`
    SELECT username, email FROM users JOIN password_reset ON user_id = id
    WHERE token_hash = ${hash} AND created_at > now() - interval '30 minutes'`)
  if (!owner) fail(400, "reset_invalid")
  const newHash = await hashPassword(password, owner.username, owner.email)
  const [user] = await one(sql`
    WITH used AS (DELETE FROM password_reset WHERE token_hash = ${hash} RETURNING user_id)
    UPDATE users SET hashed_password = ${newHash}, token_version = token_version + 1
    FROM used WHERE id = user_id
    RETURNING id, username, email, hashed_password, token_version`)
  return session(user ?? fail(400, "reset_invalid"))
}

// ── delete account ──────────────────────────────────────────────────────────

// Confirmed with the password, or with the email on accounts that only use Google.
export async function deleteAccount(me: number, confirm: string) {
  const [user] = await one(sql`SELECT email, hashed_password FROM users WHERE id = ${me}`)
  const confirmed = user.hashed_password ? await matches(confirm, user.hashed_password) : confirm === user.email
  if (!confirmed) fail(403, "bad_confirm")
  await one(sql`DELETE FROM users WHERE id = ${me}`) // everything of theirs goes with ON DELETE CASCADE
  return { ok: true }
}
