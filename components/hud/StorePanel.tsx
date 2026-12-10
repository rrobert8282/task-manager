"use client"

import { useState } from "react"
import { api } from "@/client/api"
import { setStoreState } from "@/client/store"
import { CATALOG, KINDS, look, type Item } from "@/shared/catalog"
import type { State } from "@/shared/types"
import "./StorePanel.css"

type Props = { state: State; onPreview: (item: Item | null) => void; onClose: () => void }

// Palettes and scenes. Pointing at an item previews it on the whole screen.
export default function StorePanel({ state, onPreview, onClose }: Props) {
  const [message, setMessage] = useState("")
  const current = look(state.equipped)

  async function choose(it: Item) {
    const owned = it.cost === 0 || state.owned.includes(it.key)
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
      <p className="dim">10c per task done, once per period. needs a link.</p>
      {message && <p className="alert">! {message}</p>}
      {KINDS.map(kind => (
        <section key={kind}>
          <h3 className="head"><span>{kind}</span></h3>
          <ol onMouseLeave={() => onPreview(null)}>
            {CATALOG.filter(it => it.kind === kind).map((it, i) => {
              const owned = it.cost === 0 || state.owned.includes(it.key)
              const on = current[kind] === it.key
              return (
                <li key={it.key}>
                  <button className="row" data-on={on || undefined} disabled={on || (!owned && state.coins < it.cost)}
                    onMouseEnter={() => onPreview(it)} onFocus={() => onPreview(it)} onClick={() => choose(it)}>
                    <span className="num dim">{String(i + 1).padStart(2, "0")}</span>
                    <span className="sep">//</span>
                    <span>{it.name}</span>
                    <span className="rule" />
                    <span className={on ? "accent" : owned ? "" : "dim"}>{on ? "active" : owned ? "equip" : `${it.cost}c`}</span>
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
