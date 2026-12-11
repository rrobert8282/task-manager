import type { Op, NewTask, Snapshot, State, SyncResponse, User } from "@/shared/types"
import { api, ApiError, setToken } from "./api"
import type { Dict } from "./i18n"
import { today } from "./outbox"

// The whole client state, saved in localStorage. Edits go to the outbox and
// show at once; sync() sends the outbox and gets back a fresh snapshot.

export type Status = "syncing" | "synced" | "offline"
// A feed line is written when it shows, so it follows the language.
export type FeedLine = { id: number; time: string; say: (t: Dict["feed"]) => string; tone?: "accent" | "alert" }
export type AppState = {
  session: { token: string; user: User } | null
  snapshot: Snapshot | null
  outbox: Op[]
  status: Status
  feed: FeedLine[] // this session only
  cheers: number   // counts tasks completed this session; the scene reacts to each
}

const KEY = "task-manager"
const POLL = 30_000
const listeners = new Set<() => void>()
let state: AppState | null = null

function load(): AppState {
  const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}")
  setToken(saved.session?.token ?? null)
  return { session: null, snapshot: null, outbox: [], ...saved, status: "syncing", feed: [], cheers: 0 }
}

function set(patch: Partial<AppState>) {
  state = { ...getState(), ...patch }
  const { session, snapshot, outbox } = state
  localStorage.setItem(KEY, JSON.stringify({ session, snapshot, outbox }))
  listeners.forEach(fn => fn())
}

export const getState = () => (state ??= load())
export const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } }

let lineId = 0
function log(say: FeedLine["say"], tone?: FeedLine["tone"]) {
  const time = new Date().toLocaleTimeString("en-GB")
  set({ feed: [...getState().feed, { id: lineId++, time, say, tone }].slice(-8) })
}

const titleOf = (id: string) => {
  const { snapshot, outbox } = getState()
  return snapshot?.tasks.find(t => t.id === id)?.title
    ?? outbox.flatMap(op => op.kind === "create" && op.task.id === id ? [op.task.title] : [])[0]
}

// Feed lines for what the buddy changed since the last snapshot.
function buddyNews(before: Snapshot | null, after: Snapshot) {
  if (!before || !after.buddy) return
  const old = new Map(before.tasks.map(t => [t.id, t]))
  for (const t of after.tasks) {
    if (t.owner === after.user.id) continue
    const was = old.get(t.id)
    const buddy = after.buddy.username
    if (!was) log(f => f.buddyAdded(buddy, t.title))
    else if (t.done && !was.done) log(f => f.buddyDone(buddy, t.title), "accent")
  }
}

// ── sync ────────────────────────────────────────────────────────────────────

let running: Promise<void> | null = null
let timer: ReturnType<typeof setTimeout> | undefined
let failures = 0
let lost = false
let again = false

// One request at a time. Asked again meanwhile (say, right after linking a buddy),
// it runs once more afterwards so the answer reflects the change.
export function sync(): Promise<void> {
  if (running) { again = true; return running }
  return running = send().finally(() => {
    running = null
    if (again) { again = false; sync() }
  })
}

// Hidden apps only keep retrying unsent edits; they don't poll.
function later(ms: number) {
  clearTimeout(timer)
  if (document.visibilityState === "visible" || getState().outbox.length) timer = setTimeout(sync, ms)
}

async function send() {
  const { session, outbox } = getState()
  if (!session) return
  set({ status: "syncing" })
  try {
    const res = await api<SyncResponse>("/sync", { today: today(), ops: outbox })
    const { token, ...snapshot } = res
    setToken(token)
    const before = getState()
    if (lost) log(f => f.restored, "accent")
    else if (!before.snapshot) log(f => f.synced)
    lost = false
    buddyNews(before.snapshot, snapshot)
    // Only ops were appended meanwhile, so the sent ones are the first outbox.length.
    set({ session: { token, user: res.user }, snapshot, outbox: getState().outbox.slice(outbox.length), status: "synced" })
    failures = 0
    later(getState().outbox.length ? 0 : POLL)
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return signOut()
    const queued = outbox.length
    if (!lost) log(f => f.lost(queued), "alert")
    lost = true
    set({ status: "offline" })
    failures++
    later(Math.min(60_000, 1000 * 2 ** failures)) // 2 s, 4 s, ... 60 s
  }
}

// Sync when the app comes back: tab shown, network back, Android resume.
let started = false
export function start() {
  if (started) return
  started = true
  const now = () => { failures = 0; sync() }
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && now())
  window.addEventListener("online", now)
  import("@capacitor/core").then(async ({ Capacitor }) => {
    if (!Capacitor.isNativePlatform()) return
    const [{ App }, { Network }, { checkForUpdate }] =
      await Promise.all([import("@capacitor/app"), import("@capacitor/network"), import("./update")])
    checkForUpdate()
    App.addListener("resume", () => { now(); checkForUpdate() })
    Network.addListener("networkStatusChange", s => s.connected && now())
  })
  sync()
}

// ── actions ─────────────────────────────────────────────────────────────────

function queue(op: Op) {
  set({ outbox: [...getState().outbox, op] })
  later(500)
}

export function addTask(task: Omit<NewTask, "id">) {
  log(f => f.added(task.title))
  queue({ kind: "create", task: { ...task, id: crypto.randomUUID() } })
}

export function setDone(id: string, done: boolean) {
  const title = titleOf(id)
  log(f => (done ? f.done : f.reopened)(title ?? f.task), done ? "accent" : undefined)
  if (done) set({ cheers: getState().cheers + 1 })
  queue({ kind: "done", id, done, date: today() })
}

export function editTask(id: string, description: string) {
  const title = titleOf(id)
  log(f => f.edited(title ?? f.task))
  queue({ kind: "edit", id, description })
}

export function removeTask(id: string) {
  const title = titleOf(id)
  log(f => f.deleted(title ?? f.task))
  queue({ kind: "delete", id })
}

export function signIn(session: { token: string; user: User }) {
  setToken(session.token)
  set({ session, snapshot: null, outbox: [], feed: [] })
  sync()
}

export function signOut() {
  setToken(null)
  clearTimeout(timer)
  set({ session: null, snapshot: null, outbox: [] })
}

export const setStoreState = (s: State) => {
  const { snapshot } = getState()
  if (snapshot) set({ snapshot: { ...snapshot, state: s } })
}
