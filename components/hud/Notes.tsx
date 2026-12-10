"use client"

import { useEffect, useState } from "react"
import { api } from "@/client/api"

const EMOJIS = ["👍", "🔥", "❤️", "💪", "🎉", "⭐"]
type Comment = { id: number; emoji: string | null; text: string | null }

// Buddy notes on a task. Online only: they are not part of the offline snapshot.
export default function Notes({ task, canWrite }: { task: string; canWrite: boolean }) {
  const [notes, setNotes] = useState<Comment[] | null>(null)
  const [text, setText] = useState("")
  const path = `/comments?task=${encodeURIComponent(task)}`

  const load = () => api<Comment[]>(path).then(setNotes, () => setNotes(null))
  useEffect(() => { load() }, [task])

  async function post(body: { emoji?: string; text?: string }) {
    await api(path, body).catch(() => {})
    setText("")
    load()
  }

  if (!notes) return <p className="dim">notes need a link</p>
  const counts: Record<string, number> = {}
  for (const n of notes) if (n.emoji) counts[n.emoji] = (counts[n.emoji] ?? 0) + 1

  return (
    <>
      {Object.keys(counts).length > 0 && <p>{Object.entries(counts).map(([e, n]) => n > 1 ? `${e}${n}` : e).join("  ")}</p>}
      {notes.filter(n => n.text).map(n => <p key={n.id}>“{n.text}”</p>)}
      {canWrite && (
        <>
          <p>{EMOJIS.map(e => <button key={e} className="cmd" style={{ padding: "0 4px" }} onClick={() => post({ emoji: e })}>{e}</button>)}</p>
          <form onSubmit={e => { e.preventDefault(); if (text.trim()) post({ text }) }}>
            <input maxLength={200} placeholder="leave a note ↵" value={text} onChange={e => setText(e.target.value)} style={{ width: "100%" }} />
          </form>
        </>
      )}
    </>
  )
}
