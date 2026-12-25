// Applies db/migrations/*.sql in order, each in one transaction, once.
// Statements end with ";" at the end of a line.
import { neon } from "@neondatabase/serverless"
import { readdir, readFile } from "node:fs/promises"

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set: connect a database to this project first")
const sql = neon(process.env.DATABASE_URL)
const dir = new URL("./migrations/", import.meta.url)

const statements = (text) =>
  text.split("\n").filter(line => !line.startsWith("--")).join("\n")
    .split(/;\s*$/m).map(s => s.trim()).filter(Boolean)

await sql`CREATE TABLE IF NOT EXISTS migrations (name text PRIMARY KEY, run_at timestamptz NOT NULL DEFAULT now())`
const applied = new Set((await sql`SELECT name FROM migrations`).map(row => row.name))

for (const name of (await readdir(dir)).sort()) {
  if (applied.has(name)) continue
  const text = await readFile(new URL(name, dir), "utf8")
  await sql.transaction([
    ...statements(text).map(s => sql.query(s)),
    sql`INSERT INTO migrations (name) VALUES (${name})`,
  ])
  console.log("applied", name)
}
