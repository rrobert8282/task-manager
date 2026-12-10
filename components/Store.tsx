"use client"

import { useState } from "react"
import { api } from "@/client/api"
import { setStoreState } from "@/client/store"
import { CATALOG, KINDS, look, type Item } from "@/shared/catalog"
import type { State } from "@/shared/types"
import { RuleHead } from "./gtfo"

// Each item card previews itself: it carries the same data-* attribute it would put on <html>.
const attr = (it: Item) => ({ [`data-${it.kind === "palette" ? "theme" : it.kind}`]: it.key })

export default function Store({ state }: { state: State }) {
  const [message, setMessage] = useState("")
  const current = look(state.equipped)

  async function act(path: string, key: string) {
    setMessage("")
    try { setStoreState(await api<State>(path, { key })) } catch (e) { setMessage(e instanceof Error ? e.message : "Failed") }
  }

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <p className="row"><span className="accent">{state.coins}c</span><span className="dim">earn 10c per task done. store needs a connection.</span></p>
      {message && <p className="alert">! {message}</p>}
      {KINDS.map((kind, i) => (
        <section key={kind}>
          <RuleHead index={i + 1}>{kind}</RuleHead>
          <div className="items">
            {CATALOG.filter(it => it.kind === kind).map(it => {
              const owned = it.cost === 0 || state.owned.includes(it.key)
              const on = current[kind] === it.key
              return (
                <div key={it.key} className="item" data-on={on || undefined} {...attr(it)}>
                  <span className="row"><span className="grow">{it.name}</span>{kind === "palette" && <Swatch />}</span>
                  {on ? <span className="accent">[equipped]</span>
                    : owned ? <button className="flag" onClick={() => act("/store/equip", it.key)}>[ equip ]</button>
                    : <button className="flag" disabled={state.coins < it.cost} onClick={() => act("/store/buy", it.key)}>[ buy {it.cost}c ]</button>}
                </div>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}

const Swatch = () => (
  <span className="swatch" aria-hidden="true">
    <i style={{ background: "var(--fg)" }} /><i style={{ background: "var(--accent)" }} /><i style={{ background: "var(--alert)" }} />
  </span>
)
