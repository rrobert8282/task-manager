// Deletes a user and everything that points at them, in one transaction.
// Usage: DATABASE_URL=... node scripts/delete-user.mjs <email>
import { neon } from "@neondatabase/serverless"
import { createInterface } from "node:readline/promises"

const email = process.argv[2]
if (!email) throw new Error("Usage: node scripts/delete-user.mjs <email>")

const sql = neon(process.env.DATABASE_URL)
const [user] = await sql`SELECT id, username FROM users WHERE email = ${email}`
if (!user) throw new Error(`No user with email ${email}`)

const rl = createInterface({ input: process.stdin, output: process.stdout })
const answer = await rl.question(`Delete ${user.username} <${email}> and all their data? Type the email again: `)
rl.close()
if (answer !== email) throw new Error("Did not match, nothing deleted")

// Purchases and comments on their tasks go with ON DELETE CASCADE.
await sql.transaction([
  sql`DELETE FROM task_comment WHERE author_id = ${user.id}`,
  sql`DELETE FROM buddy_link WHERE ${user.id} IN (user_a_id, user_b_id)`,
  sql`DELETE FROM buddy_invite WHERE sender_id = ${user.id}`,
  sql`DELETE FROM app_state WHERE user_id = ${user.id}`,
  sql`DELETE FROM tasks WHERE user_id = ${user.id}`,
  sql`DELETE FROM users WHERE id = ${user.id}`,
])
console.log("Deleted", user.username)
