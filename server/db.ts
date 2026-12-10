import { neon } from "@neondatabase/serverless"

// Queries are built with the sql`` tag and run with one() or all().
// all() sends several in one round trip, as one transaction.
export type Query = { text: string; params: unknown[] }
export type Row = Record<string, any>
type Runner = (queries: Query[]) => Promise<Row[][]>

export const sql = (strings: TemplateStringsArray, ...params: unknown[]): Query =>
  ({ text: strings.reduce((text, part, i) => `${text}$${i}${part}`), params })

let runner: Runner | undefined

function neonRunner(): Runner {
  const db = neon(process.env.DATABASE_URL!)
  return queries => db.transaction(queries.map(q => db.query(q.text, q.params))) as Promise<Row[][]>
}

export function setRunner(r: Runner) { runner = r }

export function all(queries: Query[]) {
  runner ??= neonRunner()
  return runner(queries)
}

export async function one(query: Query) {
  const [rows] = await all([query])
  return rows
}
