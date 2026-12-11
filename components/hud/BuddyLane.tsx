"use client"

import { useState } from "react"
import { api } from "@/client/api"
import { problem } from "@/client/i18n"
import type { ViewTask } from "@/client/outbox"
import { useT } from "@/client/settings"
import { sync } from "@/client/store"
import TaskSection from "./TaskSection"

type Props = { buddy: { id: number; username: string } | null; me: number; tasks: ViewTask[] }

// Right lane: what you share, and what your buddy is working on. Linking needs a connection.
export default function BuddyLane({ buddy, me, tasks }: Props) {
  const [code, setCode] = useState("")
  const [input, setInput] = useState("")
  const [error, setError] = useState<unknown>(null)
  const t = useT()
  const b = t.buddy

  async function act(fn: () => Promise<unknown>) {
    setError(null)
    try { await fn(); await sync() } catch (e) { setError(e) }
  }
  const message = error != null && <p className="alert" role="alert">! {problem(t, error)}</p>

  if (!buddy) return (
    <section className="boot" style={{ "--i": 4 } as React.CSSProperties}>
      <h2 className="head"><span>{b.link}</span><span className="dim">{b.none}</span></h2>
      <p className="dim" style={{ margin: "0 0 10px" }}>{b.pitch}</p>
      <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
        <button className="cmd" onClick={() => act(async () => setCode((await api<{ code: string }>("/buddy/invite", {})).code))}>[ {b.newCode} ]</button>
        {code && <button className="cmd accent" title={b.copy} onClick={() => navigator.clipboard?.writeText(code)} style={{ textTransform: "none" }}>{code}</button>}
      </div>
      <form style={{ display: "flex", gap: 12 }} onSubmit={e => { e.preventDefault(); act(() => api("/buddy/accept", { code: input })) }}>
        <input style={{ flex: 1 }} placeholder={b.paste} value={input} onChange={e => setInput(e.target.value)} />
        <button className="cmd" data-tone="accent" type="submit">[ {b.link} ]</button>
      </form>
      {message}
    </section>
  )

  const names = { [me]: b.you, [buddy.id]: buddy.username }
  return (
    <>
      <section className="boot" style={{ "--i": 4 } as React.CSSProperties}>
        <h2 className="head">
          <span>{b.link} <span className="dim">//</span> <span className="accent">{buddy.username}</span></span>
          <button className="cmd" onClick={() => confirm(b.confirmUnlink(buddy.username)) && act(() => api("/buddy", undefined, "DELETE"))}>[ {b.unlink} ]</button>
        </h2>
        {message}
      </section>
      <TaskSection index={5} label={t.tasks.shared} me={me} shared names={names} tasks={tasks.filter(t => t.is_shared)} />
      <TaskSection index={6} label={t.tasks.buddyOpen(buddy.username)} me={me} readOnly
        tasks={tasks.filter(t => t.owner === buddy.id && !t.is_shared)} />
    </>
  )
}
