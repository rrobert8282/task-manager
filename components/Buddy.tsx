"use client"

import { useState } from "react"
import { api } from "@/client/api"
import type { ViewTask } from "@/client/outbox"
import { sync } from "@/client/store"
import { Button, RuleHead } from "./gtfo"
import { TaskList } from "./Tasks"

type Props = { tasks: ViewTask[]; me: number; buddy: { id: number; username: string } | null }

export default function Buddy({ tasks, me, buddy }: Props) {
  const [code, setCode] = useState("")
  const [input, setInput] = useState("")
  const [message, setMessage] = useState("")

  async function act(fn: () => Promise<unknown>) {
    setMessage("")
    try { await fn(); await sync() } catch (e) { setMessage(e instanceof Error ? e.message : "Failed") }
  }

  if (buddy) {
    const theirs = tasks.filter(t => t.owner === buddy.id && !t.is_shared)
    return (
      <div className="columns">
        <section className="panel">
          <RuleHead index={1} aside="linked">buddy</RuleHead>
          <div className="row">
            <span className="grow accent">{buddy.username}</span>
            <Button variant="danger" onClick={() => confirm(`Unlink ${buddy.username}?`) && act(() => api("/buddy", undefined, "DELETE"))}>unlink</Button>
          </div>
          {message && <p className="alert">! {message}</p>}
        </section>
        {(["daily", "weekly", "date"] as const).map((type, i) => (
          <TaskList key={type} index={i + 2} title={`${buddy.username}/${type}`} me={me} readOnly
            tasks={theirs.filter(t => t.task_type === type)} />
        ))}
      </div>
    )
  }

  return (
    <section className="panel" style={{ display: "grid", gap: 14, maxWidth: 520 }}>
      <RuleHead index={1} aside="not linked">buddy</RuleHead>
      <p className="dim">Link with a friend to share tasks and leave each other notes. Works online only.</p>
      <div className="row">
        <Button onClick={() => act(async () => setCode((await api<{ code: string }>("/buddy/invite", {})).code))}>new invite code</Button>
        {code && <code className="accent" onClick={() => navigator.clipboard?.writeText(code)}>{code}</code>}
      </div>
      <form className="row" onSubmit={e => { e.preventDefault(); act(() => api("/buddy/accept", { code: input })) }}>
        <span className="accent">&gt;</span>
        <input className="grow" placeholder="paste a code" value={input} onChange={e => setInput(e.target.value)} />
        <Button type="submit" variant="primary">link</Button>
      </form>
      {message && <p className="alert">! {message}</p>}
    </section>
  )
}
