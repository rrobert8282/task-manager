import { PGlite } from "@electric-sql/pglite"
import { readdirSync, readFileSync } from "node:fs"
import type { Runner } from "./db"

// An embedded Postgres for development and tests, with every migration applied.

export function pgliteRunner(pg: PGlite): Runner {
  return queries => pg.transaction(async tx => {
    const out = []
    for (const q of queries) out.push((await tx.query(q.text, q.params)).rows as any[])
    return out
  })
}

export async function migrate(pg: PGlite) {
  await pg.exec("CREATE TABLE IF NOT EXISTS migrations (name text PRIMARY KEY, run_at timestamptz NOT NULL DEFAULT now())")
  const applied = new Set((await pg.query<{ name: string }>("SELECT name FROM migrations")).rows.map(r => r.name))
  const dir = `${process.cwd()}/db/migrations/`
  for (const name of readdirSync(dir).sort()) {
    if (applied.has(name)) continue
    await pg.exec(readFileSync(dir + name, "utf8"))
    await pg.query("INSERT INTO migrations (name) VALUES ($1)", [name])
  }
}

// Saved in .pglite/ so accounts and tasks survive restarts. Delete the folder to start over.
export async function localRunner(dir: string) {
  const pg = new PGlite(`${process.cwd()}/${dir}`)
  await migrate(pg)
  console.log(`Using the local database in ${dir}/ (no DATABASE_URL set)`)
  return pgliteRunner(pg)
}
