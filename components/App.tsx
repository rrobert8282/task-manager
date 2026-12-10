"use client"

import { useEffect, useState, useSyncExternalStore } from "react"
import { view } from "@/client/outbox"
import { getState, signOut, start, subscribe } from "@/client/store"
import { look } from "@/shared/catalog"
import Buddy from "./Buddy"
import Login from "./Login"
import Stats from "./Stats"
import StatusTag from "./StatusTag"
import Store from "./Store"
import Tasks from "./Tasks"

const TABS = ["tasks", "buddy", "store", "stats"] as const

export const useApp = () => useSyncExternalStore(subscribe, getState, () => null)

export default function App() {
  const app = useApp()
  const [tab, setTab] = useState<(typeof TABS)[number]>("tasks")
  const equipped = app?.snapshot?.state.equipped

  useEffect(start, [])
  useEffect(() => {
    if (!equipped) return
    for (const [kind, key] of Object.entries(look(equipped)))
      document.documentElement.dataset[kind === "palette" ? "theme" : kind] = key
  }, [equipped])

  if (!app) return null
  if (!app.session) return <Login />

  const { session, snapshot, outbox, status } = app
  const me = session.user.id
  const tasks = view(snapshot?.tasks ?? [], outbox, me)

  function leave() {
    if (!outbox.length || confirm(`${outbox.length} change(s) are not synced yet and will be lost. Sign out?`)) signOut()
  }

  return (
    <main className="shell">
      <header className="top">
        <h1>TASK_MGR</h1>
        <span>{session.user.username}</span>
        <span className="accent">{snapshot?.state.coins ?? "–"}c</span>
        <StatusTag status={status}>{outbox.length ? `${outbox.length} pending` : status}</StatusTag>
        <span className="grow" />
        <nav className="tabs">
          {TABS.map((t, i) => (
            <button key={t} aria-current={tab === t || undefined} onClick={() => setTab(t)}>{i + 1}:{t}</button>
          ))}
          <button onClick={leave}>exit</button>
        </nav>
      </header>

      {tab === "tasks" && <Tasks tasks={tasks} me={me} />}
      {tab === "buddy" && <Buddy tasks={tasks} me={me} buddy={snapshot?.buddy ?? null} />}
      {tab === "store" && snapshot && <Store state={snapshot.state} />}
      {tab === "stats" && <Stats tasks={tasks.filter(t => t.owner === me)} coins={snapshot?.state.coins ?? 0} />}
    </main>
  )
}
