"use client"

import { useState } from "react"
import { api } from "@/client/api"
import type { ViewTask } from "@/client/outbox"
import { sync } from "@/client/store"
import TaskSection from "./TaskSection"

type Props = { buddy: { id: number; username: string } | null; me: number; tasks: ViewTask[] }

// Right lane: what you share, and what your buddy is working on. Linking needs a connection.
export default function BuddyLane({ buddy, me, tasks }: Props) {
  const [code, setCode] = useState("")
  const [input, setInput] = useState("")
  const [message, setMessage] = useState("")

  async function act(fn: () => Promise<unknown>) {
    setMessage("")
    try { await fn(); await sync() } catch (e) { setMessage(e instanceof Error ? e.message : "failed") }
  }

  if (!buddy) return (
    <section className="boot" style={{ "--i": 4 } as React.CSSProperties}>
      <h2 className="head"><span>link</span><span className="dim">none</span></h2>
      <p className="dim" style={{ margin: "0 0 10px" }}>pair with a buddy to share tasks and leave notes</p>
      <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
        <button className="cmd" onClick={() => act(async () => setCode((await api<{ code: string }>("/buddy/invite", {})).code))}>[ new code ]</button>
        {code && <button className="cmd accent" title="copy" onClick={() => navigator.clipboard?.writeText(code)} style={{ textTransform: "none" }}>{code}</button>}
      </div>
      <form style={{ display: "flex", gap: 12 }} onSubmit={e => { e.preventDefault(); act(() => api("/buddy/accept", { code: input })) }}>
        <input style={{ flex: 1 }} placeholder="paste a code" value={input} onChange={e => setInput(e.target.value)} />
        <button className="cmd" data-tone="accent" type="submit">[ link ]</button>
      </form>
      {message && <p className="alert">! {message}</p>}
    </section>
  )

  const names = { [me]: "you", [buddy.id]: buddy.username }
  return (
    <>
      <section className="boot" style={{ "--i": 4 } as React.CSSProperties}>
        <h2 className="head">
          <span>link <span className="dim">//</span> <span className="accent">{buddy.username}</span></span>
          <button className="cmd" onClick={() => confirm(`Unlink ${buddy.username}?`) && act(() => api("/buddy", undefined, "DELETE"))}>[ unlink ]</button>
        </h2>
        {message && <p className="alert">! {message}</p>}
      </section>
      <TaskSection index={5} label="shared" me={me} shared names={names} tasks={tasks.filter(t => t.is_shared)} />
      <TaskSection index={6} label={`${buddy.username} // open`} me={me} readOnly
        tasks={tasks.filter(t => t.owner === buddy.id && !t.is_shared)} />
    </>
  )
}
