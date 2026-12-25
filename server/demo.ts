import { randomBytes, randomUUID } from "node:crypto"
import type { TaskType } from "@/shared/types"
import { all, one, sql, type Query } from "./db"
import { fail, signToken } from "./http"

// The public demo, a deployment of its own with NEXT_PUBLIC_DEMO=1 and its own database. Each
// visitor gets a throwaway account with sample tasks and a buddy who has tasks too, so nothing one
// visitor does reaches another. Accounts last a day: making one clears out the expired ones.

export const isDemo = () => process.env.NEXT_PUBLIC_DEMO === "1"

const LIFETIME_MS = 24 * 3600_000
const MAX_USERS = 2000 // two per visitor: past this, new visitors wait for old accounts to expire
// Demo emails carry their creation time; .invalid is reserved, so no real address can match.
const PATTERN = "demo-%@demo.invalid"
const address = (now: number) => `demo-${now}-${randomBytes(4).toString("hex")}@demo.invalid`

type Sample = { title: string; description: string; type: TaskType; repeats: boolean; due?: number; private?: boolean; shared?: boolean }
type Seed = { me: string; buddy: string; mine: Sample[]; theirs: Sample[]; notes: [task: number, emoji: string, text: string][] }

// due: days from today. notes: the buddy's, on my tasks (by index in mine).
const SEEDS: Record<"en" | "es", Seed> = {
  en: {
    me: "guest",
    buddy: "kai",
    mine: [
      { title: "Stretch for five minutes", description: "", type: "daily", repeats: true },
      { title: "Read ten pages", description: "Any book counts.", type: "daily", repeats: true },
      { title: "Plan the week", description: "Pick three things that matter.", type: "weekly", repeats: true },
      { title: "Send the invoice", description: "", type: "date", repeats: false, due: 2 },
      { title: "Go for a run together", description: "Either of us can tick this one.", type: "weekly", repeats: true, shared: true },
      { title: "Birthday gift for mom", description: "Only I can see this.", type: "date", repeats: false, due: 9, private: true },
    ],
    theirs: [
      { title: "Practice guitar", description: "", type: "daily", repeats: true },
      { title: "Finish the book club book", description: "", type: "date", repeats: false, due: 5 },
      { title: "Water the plants", description: "", type: "weekly", repeats: true, shared: true },
    ],
    notes: [[1, "🔥", "three days in a row!"], [3, "👀", "don't forget this one"]],
  },
  es: {
    me: "invitado",
    buddy: "kai",
    mine: [
      { title: "Estirarme cinco minutos", description: "", type: "daily", repeats: true },
      { title: "Leer diez páginas", description: "Cualquier libro cuenta.", type: "daily", repeats: true },
      { title: "Planear la semana", description: "Elegir tres cosas importantes.", type: "weekly", repeats: true },
      { title: "Enviar la factura", description: "", type: "date", repeats: false, due: 2 },
      { title: "Salir a correr juntos", description: "Cualquiera de los dos puede marcarla.", type: "weekly", repeats: true, shared: true },
      { title: "Regalo de cumpleaños para mamá", description: "Solo yo la veo.", type: "date", repeats: false, due: 9, private: true },
    ],
    theirs: [
      { title: "Practicar guitarra", description: "", type: "daily", repeats: true },
      { title: "Terminar el libro del club", description: "", type: "date", repeats: false, due: 5 },
      { title: "Regar las plantas", description: "", type: "weekly", repeats: true, shared: true },
    ],
    notes: [[1, "🔥", "¡tres días seguidos!"], [3, "👀", "no olvides esta"]],
  },
}

const DATE = /^\d{4}-\d{2}-\d{2}$/
const addDays = (date: string, days: number) => {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

const insertTask = (owner: number, id: string, s: Sample, today: string) => sql`
  INSERT INTO tasks (client_id, user_id, title, description, task_type, repeats, due_date, is_private, is_shared)
  VALUES (${id}, ${owner}, ${s.title}, ${s.description}, ${s.type}::tasktype, ${s.repeats},
    ${s.due === undefined ? null : addDays(today, s.due)}::date, ${s.private ?? false}, ${s.shared ?? false})`

/** Deletes the demo accounts made before `cutoff`, and everything that points at them. */
function expire(cutoff: number): Query[] {
  const ids = `(SELECT id FROM users WHERE email LIKE $1 AND split_part(email, '-', 2)::bigint < $2)`
  const params = [PATTERN, cutoff]
  const q = (text: string) => ({ text, params })
  return [
    q(`DELETE FROM task_comment WHERE author_id IN ${ids}`),
    q(`DELETE FROM buddy_link WHERE user_a_id IN ${ids} OR user_b_id IN ${ids}`),
    q(`DELETE FROM buddy_invite WHERE sender_id IN ${ids}`),
    q(`DELETE FROM app_state WHERE user_id IN ${ids}`),
    q(`DELETE FROM tasks WHERE user_id IN ${ids}`), // the notes on them cascade
    q(`DELETE FROM users WHERE id IN ${ids}`), // and their purchases
  ]
}

/** A fresh sandbox: the visitor, their buddy, sample tasks and notes. Returns the visitor's session. */
export async function createDemo(lang: string, today: string, now = Date.now()) {
  if (!isDemo()) fail(404, "demo_only")
  if (!DATE.test(today)) today = new Date(now).toISOString().slice(0, 10)
  const seed = SEEDS[lang === "es" ? "es" : "en"]

  const results = await all([
    ...expire(now - LIFETIME_MS),
    sql`SELECT count(*)::int AS count FROM users WHERE email LIKE ${PATTERN}`,
  ])
  const [{ count }] = results.at(-1)!
  if (count >= MAX_USERS) fail(503, "demo_full")

  const [myEmail, buddyEmail] = [address(now), address(now)]
  const users = await one(sql`
    WITH u AS (
      INSERT INTO users (email, username) VALUES (${myEmail}, ${seed.me}), (${buddyEmail}, ${seed.buddy})
      RETURNING id, username, email, token_version
    ), s AS (INSERT INTO app_state (user_id, coins) SELECT id, 150 FROM u)
    SELECT * FROM u`)
  const me = users.find(u => u.email === myEmail)!
  const buddy = users.find(u => u.email === buddyEmail)!

  const mine = seed.mine.map(() => randomUUID())
  await all([
    sql`INSERT INTO buddy_link (user_a_id, user_b_id) VALUES (${me.id}, ${buddy.id})`,
    ...seed.mine.map((s, i) => insertTask(me.id, mine[i], s, today)),
    ...seed.theirs.map(s => insertTask(buddy.id, randomUUID(), s, today)),
    ...seed.notes.map(([task, emoji, text]) => sql`
      INSERT INTO task_comment (task_id, author_id, emoji, text)
      SELECT id, ${buddy.id}, ${emoji}, ${text} FROM tasks WHERE user_id = ${me.id} AND client_id = ${mine[task]}`),
  ])
  const { id, username, email, token_version } = me
  return { token: await signToken({ id, token_version }), user: { id, username, email, has_password: false } }
}
