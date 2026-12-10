import { neon } from "@neondatabase/serverless"

// Queries are built with the sql`` tag and run with one() or all().
// all() sends several in one round trip, as one transaction.
export type Query = { text: string; params: unknown[] }
export type Row = Record<string, any>
export type Runner = (queries: Query[]) => Promise<Row[][]>

export const sql = (strings: TemplateStringsArray, ...params: unknown[]): Query =>
  ({ text: strings.reduce((text, part, i) => `${text}$${i}${part}`), params })

let runner: Promise<Runner> | undefined

function neonRunner(): Runner {
  const db = neon(process.env.DATABASE_URL!)
  return queries => db.transaction(queries.map(q => db.query(q.text, q.params))) as Promise<Row[][]>
}

// Without DATABASE_URL, development uses a local database (see local-db.ts).
async function defaultRunner() {
  if (process.env.DATABASE_URL) return neonRunner()
  const dir = process.env.LOCAL_DB ?? (process.env.NODE_ENV === "production" ? "" : ".pglite") // LOCAL_DB: end-to-end tests
  if (!dir) throw new Error("DATABASE_URL is not set")
  return (await import("./local-db")).localRunner(dir)
}

export function setRunner(r: Runner) { runner = Promise.resolve(r) }

export async function all(queries: Query[]) {
  runner ??= defaultRunner()
  return (await runner)(queries)
}

export async function one(query: Query) {
  const [rows] = await all([query])
  return rows
}
