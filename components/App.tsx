"use client"

import { useEffect, useState, useSyncExternalStore } from "react"
import { applyLook } from "@/client/look"
import { today, view } from "@/client/outbox"
import { useSettings, useT } from "@/client/settings"
import { getState, start, subscribe } from "@/client/store"
import { look, type Item } from "@/shared/catalog"
import BuddyLane from "./hud/BuddyLane"
import Feed from "./hud/Feed"
import Readout from "./hud/Readout"
import SettingsPanel from "./hud/SettingsPanel"
import StorePanel from "./hud/StorePanel"
import TaskSection from "./hud/TaskSection"
import TopBar from "./hud/TopBar"
import Login, { resetToken } from "./Login"
import Scene from "./Scene"
import "./App.css"

export const useApp = () => useSyncExternalStore(subscribe, getState, () => null)

// One screen, in layers like gtfo-ui: z0 the scene, z2 the HUD, z3 the screen fx.
export default function App() {
  const app = useApp()
  const settings = useSettings()
  const t = useT()
  const [panel, setPanel] = useState<"store" | "settings" | null>(null)
  const [preview, setPreview] = useState<Item | null>(null)

  const equipped = app?.snapshot?.state.equipped ?? {}
  const shown = { ...look(equipped), ...(preview && { [preview.kind]: preview.key }) }

  useEffect(start, [])
  useEffect(() => applyLook(shown.palette, settings), [shown.palette, settings])

  if (!app) return null
  if (!app.session || resetToken()) return (
    <div className="app">
      <Scene scene="ocean" palette={shown.palette} progress={0.7} overdue={false} />
      <Login />
      <div className="fx" />
    </div>
  )

  const { session, snapshot, outbox, status } = app
  const me = session.user.id
  const tasks = view(snapshot?.tasks ?? [], outbox, me)
  const mine = tasks.filter(t => t.owner === me)
  const own = (type: string) => mine.filter(t => !t.is_shared && t.task_type === type)

  // The scene shows the day: how much of today's work is done, and whether anything is late.
  const now = today()
  const due = mine.filter(t => t.task_type !== "date" || (t.due_date ?? now) <= now)
  const progress = due.length ? due.filter(t => t.done).length / due.length : 0.5
  const overdue = mine.some(t => t.task_type === "date" && !t.done && t.due_date != null && t.due_date < now)
  const signal = status === "offline" ? "offline" : outbox.length ? "pending" : "ok"
  const close = () => { setPreview(null); setPanel(null) }

  return (
    <div className="app" data-signal={signal}>
      <Scene scene={shown.scene} palette={shown.palette} progress={progress} overdue={overdue} muted={signal === "offline"} cheer={app.cheers} />
      <main className="hud">
        <TopBar user={session.user.username} coins={snapshot?.state.coins} status={status} pending={outbox.length}
          overdue={overdue} onStore={() => setPanel("store")} onSettings={() => setPanel("settings")} />
        <div className="hud-main">
          <div className="lane">
            <TaskSection index={1} label={t.tasks.daily} type="daily" me={me} tasks={own("daily")} />
            <TaskSection index={2} label={t.tasks.weekly} type="weekly" me={me} tasks={own("weekly")} />
            <TaskSection index={3} label={t.tasks.dated} type="date" me={me} tasks={own("date")} />
          </div>
          <div className="lane">
            <BuddyLane buddy={snapshot?.buddy ?? null} me={me} tasks={tasks} />
          </div>
        </div>
        <footer className="hud-foot">
          <Readout user={session.user.username} coins={snapshot?.state.coins ?? 0} progress={progress} due={due.length}
            scene={shown.scene} mine={mine} />
          <Feed lines={app.feed} />
        </footer>
      </main>
      {panel === "store" && snapshot && <StorePanel state={snapshot.state} onPreview={setPreview} onClose={close} />}
      {panel === "settings" && <SettingsPanel user={session.user} scene={shown.scene} palette={shown.palette} progress={progress} onClose={close} />}
      <div className="fx" aria-hidden="true" />
    </div>
  )
}
