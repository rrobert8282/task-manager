"use client"

import { useState } from "react"
import { api } from "@/client/api"
import { problem } from "@/client/i18n"
import { useT } from "@/client/settings"
import { setStoreState } from "@/client/store"
import { CATALOG, KINDS, look, type Item } from "@/shared/catalog"
import type { State } from "@/shared/types"
import type { Dict } from "@/client/i18n"
import "./Panel.css"
import "./StorePanel.css"

type Props = { state: State; onPreview: (item: Item | null) => void; onClose: () => void }

// Palettes and scenes. Pointing at an item previews it on the whole screen;
// on touch screens the first tap previews and the second buys or equips.
const touch = () => !matchMedia("(hover: hover)").matches

export default function StorePanel({ state, onPreview, onClose }: Props) {
  const [message, setMessage] = useState<((t: Dict) => string) | null>(null) // in the language at the time it shows
  const [picked, setPicked] = useState<string | null>(null)
  const current = look(state.equipped)
  const t = useT()

  async function choose(it: Item) {
    const owned = it.cost === 0 || state.owned.includes(it.key)
    if (touch() && picked !== it.key) { setPicked(it.key); onPreview(it); return }
    if (current[it.kind] === it.key) return
    if (!owned && state.coins < it.cost) return setMessage(() => (t: Dict) => t.store.needs(t.items[it.key], it.cost))
    setMessage(null)
    try {
      if (!owned) setStoreState(await api<State>("/store/buy", { key: it.key }))
      setStoreState(await api<State>("/store/equip", { key: it.key }))
    } catch (e) {
      setMessage(() => (t: Dict) => problem(t, e))
    }
  }

  return (
    <aside className="panel store" onKeyDown={e => e.key === "Escape" && onClose()}>
      <h2 className="head"><span>{t.store.title} <span className="dim">//</span> <span className="accent num">{state.coins}{t.bar.coins}</span></span>
        <button className="cmd" onClick={onClose} autoFocus>[ {t.store.close} ]</button></h2>
      {/* one fixed-height line, so a message never shifts the list under the pointer */}
      <p className={`note ${message ? "alert" : "dim"}`}>{message ? `! ${message(t)}` : t.store.note}</p>
      {KINDS.map(kind => (
        <section key={kind}>
          <h3 className="head"><span>{t.store[kind]}</span></h3>
          <ol onPointerLeave={e => e.pointerType === "mouse" && onPreview(null)}>
            {CATALOG.filter(it => it.kind === kind).map((it, i) => {
              const owned = it.cost === 0 || state.owned.includes(it.key)
              const on = current[kind] === it.key
              const locked = !owned && state.coins < it.cost
              const action = on ? t.store.active : owned ? t.store.equip : `${it.cost}${t.bar.coins}`
              return (
                <li key={it.key}>
                  <button className="row" data-on={on || undefined} data-locked={locked || undefined} data-picked={picked === it.key || undefined}
                    onPointerEnter={e => e.pointerType === "mouse" && onPreview(it)} onFocus={() => onPreview(it)} onClick={() => choose(it)}>
                    <span className="num dim">{String(i + 1).padStart(2, "0")}</span>
                    <span className="sep">//</span>
                    <span>{t.items[it.key]}</span>
                    <span className="rule" />
                    <span className={on ? "accent" : owned ? "" : "dim"}>{picked === it.key && !on ? t.store.tap(action) : action}</span>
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
