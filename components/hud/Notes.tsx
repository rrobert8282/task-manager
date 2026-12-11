"use client"

import { useEffect, useState } from "react"
import { api } from "@/client/api"
import { useT } from "@/client/settings"

const EMOJIS = ["👍", "🔥", "❤️", "💪", "🎉", "⭐"]
type Comment = { id: number; emoji: string | null; text: string | null }

// Buddy notes on a task. Online only: they are not part of the offline snapshot.
export default function Notes({ task, canWrite }: { task: string; canWrite: boolean }) {
  const [notes, setNotes] = useState<Comment[] | null>(null)
  const [text, setText] = useState("")
  const path = `/comments?task=${encodeURIComponent(task)}`
  const t = useT().notes

  const load = () => api<Comment[]>(path).then(setNotes, () => setNotes(null))
  useEffect(() => { load() }, [task])

  async function post(body: { emoji?: string; text?: string }) {
    await api(path, body).catch(() => {})
    setText("")
    load()
  }

  if (!notes) return <p className="dim">{t.offline}</p>
  const counts: Record<string, number> = {}
  for (const n of notes) if (n.emoji) counts[n.emoji] = (counts[n.emoji] ?? 0) + 1

  return (
    <>
      {Object.keys(counts).length > 0 && <p>{Object.entries(counts).map(([e, n]) => n > 1 ? `${e}${n}` : e).join("  ")}</p>}
      {notes.filter(n => n.text).map(n => <p key={n.id}>“{n.text}”</p>)}
      {canWrite && (
        <>
          <p>{EMOJIS.map(e => <button key={e} className="cmd emoji" onClick={() => post({ emoji: e })}>{e}</button>)}</p>
          <form onSubmit={e => { e.preventDefault(); if (text.trim()) post({ text }) }}>
            <input maxLength={200} placeholder={t.leave} value={text} onChange={e => setText(e.target.value)} />
          </form>
        </>
      )}
    </>
  )
}
