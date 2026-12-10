import type { Op, NewTask, Snapshot, State, SyncResponse, User } from "@/shared/types"
import { api, ApiError, setToken } from "./api"
import { today } from "./outbox"

// The whole client state, saved in localStorage. Edits go to the outbox and
// show at once; sync() sends the outbox and gets back a fresh snapshot.

export type Status = "syncing" | "synced" | "offline"
export type AppState = {
  session: { token: string; user: User } | null
  snapshot: Snapshot | null
  outbox: Op[]
  status: Status
  lastSync: number | null
}

const KEY = "task-manager"
const POLL = 30_000
const listeners = new Set<() => void>()
let state: AppState | null = null

function load(): AppState {
  const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}")
  setToken(saved.session?.token ?? null)
  return { session: null, snapshot: null, outbox: [], lastSync: null, ...saved, status: "syncing" }
}

function set(patch: Partial<AppState>) {
  state = { ...getState(), ...patch }
  const { session, snapshot, outbox, lastSync } = state
  localStorage.setItem(KEY, JSON.stringify({ session, snapshot, outbox, lastSync }))
  listeners.forEach(fn => fn())
}

export const getState = () => (state ??= load())
export const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } }

// ── sync ────────────────────────────────────────────────────────────────────

let running: Promise<void> | null = null
let timer: ReturnType<typeof setTimeout> | undefined
let failures = 0

export const sync = () => (running ??= send().finally(() => { running = null }))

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
    // Only ops were appended meanwhile, so the sent ones are the first outbox.length.
    set({ session: { token, user: res.user }, snapshot, outbox: getState().outbox.slice(outbox.length), status: "synced", lastSync: Date.now() })
    failures = 0
    later(getState().outbox.length ? 0 : POLL)
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return signOut()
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
    const [{ App }, { Network }] = await Promise.all([import("@capacitor/app"), import("@capacitor/network")])
    App.addListener("resume", now)
    Network.addListener("networkStatusChange", s => s.connected && now())
  })
  sync()
}

// ── actions ─────────────────────────────────────────────────────────────────

function queue(op: Op) {
  set({ outbox: [...getState().outbox, op] })
  later(500)
}

export const addTask = (task: Omit<NewTask, "id">) => queue({ kind: "create", task: { ...task, id: crypto.randomUUID() } })
export const setDone = (id: string, done: boolean) => queue({ kind: "done", id, done, date: today() })
export const removeTask = (id: string) => queue({ kind: "delete", id })

export function signIn(session: { token: string; user: User }) {
  setToken(session.token)
  set({ session, snapshot: null, outbox: [], lastSync: null })
  sync()
}

export function signOut() {
  setToken(null)
  clearTimeout(timer)
  set({ session: null, snapshot: null, outbox: [], lastSync: null })
}

export const setStoreState = (s: State) => {
  const { snapshot } = getState()
  if (snapshot) set({ snapshot: { ...snapshot, state: s } })
}
