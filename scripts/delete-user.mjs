// Deletes a user and everything that points at them.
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

await sql`DELETE FROM users WHERE id = ${user.id}` // the rest goes with ON DELETE CASCADE
console.log("Deleted", user.username)
