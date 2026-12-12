"use client"

import { setSettings, useSettings, useT } from "@/client/settings"
import type { User } from "@/shared/types"
import Basics from "../Basics"
import { Meter } from "../gtfo"
import Mark from "../Mark"
import Scene from "../Scene"
import StatusTag from "../StatusTag"
import DeleteAccount from "./DeleteAccount"
import "./Panel.css"
import "./SettingsPanel.css"

type Props = { user: User; scene: string; palette: string; progress: number; onClose: () => void }

// This device's settings. Each change shows at once, here and on the whole screen.
export default function SettingsPanel({ user, scene, palette, progress, onClose }: Props) {
  const { ui, scene: glow } = useSettings()
  const t = useT()

  const slider = (id: string, label: string, value: number, set: (v: number) => void) => <>
    <h3 className="head"><label htmlFor={id}>{label}</label><span className="num accent">{value}</span></h3>
    <input id={id} type="range" min={0} max={100} value={value} onChange={e => set(+e.target.value)} />
  </>

  return (
    <aside className="panel settings" onKeyDown={e => e.key === "Escape" && onClose()}>
      <h2 className="head"><span>{t.settings.title}</span><button className="cmd" onClick={onClose} autoFocus>[ {t.store.close} ]</button></h2>
      <Basics />

      <section>
        {slider("ui-brightness", t.settings.ui, ui, v => setSettings({ ui: v }))}
        <div className="sample-ui" inert>
          <div className="brand"><Mark now={new Date(0)} />TASK OPS <span className="dim">// {t.settings.sample}</span></div>
          <p className="head"><span>{t.tasks.daily}</span><span className="dim num">1/2</span></p>
          <p className="row"><span className="num dim">01</span><span className="sep">//</span><span>{t.items.ocean}</span><span className="rule" /><span className="accent">{t.tasks.done}</span></p>
          <p className="row"><span className="num dim">02</span><span className="sep">//</span><span>{t.items.forest}</span><span className="rule" /><span className="alert">{t.tasks.late}</span></p>
          <p className="line"><StatusTag status="synced">{t.bar.synced}</StatusTag><span className="cmd">[ {t.bar.store} ]</span></p>
          <Meter value={0.6} segments={20} />
          <input placeholder={t.tasks.describe} tabIndex={-1} readOnly />
        </div>
      </section>

      <section>
        {slider("scene-brightness", t.settings.scene, glow, v => setSettings({ scene: v }))}
        <Scene sample scene={scene} palette={palette} progress={progress} overdue={false} />
        <p className="dim caption">{t.readout.scene} // {t.items[scene]}</p>
      </section>

      <button className="cmd" onClick={() => setSettings({ ui: 50, scene: 50 })}>[ {t.settings.reset} ]</button>
      <DeleteAccount user={user} />
    </aside>
  )
}
