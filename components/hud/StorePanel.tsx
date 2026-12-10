"use client"

import { useState } from "react"
import { api } from "@/client/api"
import { setStoreState } from "@/client/store"
import { CATALOG, KINDS, look, type Item } from "@/shared/catalog"
import type { State } from "@/shared/types"
import "./StorePanel.css"

type Props = { state: State; onPreview: (item: Item | null) => void; onClose: () => void }

// Palettes and scenes. Pointing at an item previews it on the whole screen;
// on touch screens the first tap previews and the second buys or equips.
const touch = () => !matchMedia("(hover: hover)").matches

export default function StorePanel({ state, onPreview, onClose }: Props) {
  const [message, setMessage] = useState("")
  const [picked, setPicked] = useState<string | null>(null)
  const current = look(state.equipped)

  async function choose(it: Item) {
    const owned = it.cost === 0 || state.owned.includes(it.key)
    if (touch() && picked !== it.key) { setPicked(it.key); onPreview(it); return }
    if (current[it.kind] === it.key) return
    if (!owned && state.coins < it.cost) return setMessage(`${it.name} needs ${it.cost}c`)
    setMessage("")
    try {
      if (!owned) setStoreState(await api<State>("/store/buy", { key: it.key }))
      setStoreState(await api<State>("/store/equip", { key: it.key }))
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "failed")
    }
  }

  return (
    <aside className="store" onKeyDown={e => e.key === "Escape" && onClose()}>
      <h2 className="head"><span>store <span className="dim">//</span> <span className="accent num">{state.coins}c</span></span>
        <button className="cmd" onClick={onClose} autoFocus>[ close ]</button></h2>
      {/* one fixed-height line, so a message never shifts the list under the pointer */}
      <p className={`note ${message ? "alert" : "dim"}`}>{message ? `! ${message}` : "10c per task done, once per period. needs a link."}</p>
      {KINDS.map(kind => (
        <section key={kind}>
          <h3 className="head"><span>{kind}</span></h3>
          <ol onPointerLeave={e => e.pointerType === "mouse" && onPreview(null)}>
            {CATALOG.filter(it => it.kind === kind).map((it, i) => {
              const owned = it.cost === 0 || state.owned.includes(it.key)
              const on = current[kind] === it.key
              const locked = !owned && state.coins < it.cost
              const action = on ? "active" : owned ? "equip" : `${it.cost}c`
              return (
                <li key={it.key}>
                  <button className="row" data-on={on || undefined} data-locked={locked || undefined} data-picked={picked === it.key || undefined}
                    onPointerEnter={e => e.pointerType === "mouse" && onPreview(it)} onFocus={() => onPreview(it)} onClick={() => choose(it)}>
                    <span className="num dim">{String(i + 1).padStart(2, "0")}</span>
                    <span className="sep">//</span>
                    <span>{it.name}</span>
                    <span className="rule" />
                    <span className={on ? "accent" : owned ? "" : "dim"}>{picked === it.key && !on ? `tap: ${action}` : action}</span>
                  </button>
                </li>
              )
            })}
          </ol>
        </section>
      ))}
    </aside>
  )
}
