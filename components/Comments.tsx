"use client"

import { useEffect, useState } from "react"
import { api } from "@/client/api"

const EMOJIS = ["👍", "🔥", "❤️", "💪", "🎉", "⭐"]
type Comment = { id: number; emoji: string | null; text: string | null }

// Online only: comments are not part of the offline snapshot.
export default function Comments({ task, canWrite }: { task: string; canWrite: boolean }) {
  const [comments, setComments] = useState<Comment[] | null>(null)
  const [text, setText] = useState("")
  const path = `/comments?task=${encodeURIComponent(task)}`

  const load = () => api<Comment[]>(path).then(setComments, () => setComments(null))
  useEffect(() => { load() }, [task])

  async function post(body: { emoji?: string; text?: string }) {
    await api(path, body).catch(() => {})
    setText("")
    load()
  }

  if (!comments) return <span className="dim">comments need a connection</span>
  const counts: Record<string, number> = {}
  for (const c of comments) if (c.emoji) counts[c.emoji] = (counts[c.emoji] ?? 0) + 1
  const reactions = Object.entries(counts).map(([e, n]) => n > 1 ? `${e}${n}` : e).join(" ")

  return (
    <div className="row" style={{ alignItems: "start", flexDirection: "column", gap: 4 }}>
      {reactions && <span>{reactions}</span>}
      {comments.filter(c => c.text).map(c => <span key={c.id}>“{c.text}”</span>)}
      {!comments.length && !canWrite && <span>no notes</span>}
      {canWrite && (
        <>
          <span className="emojis">{EMOJIS.map(e => <button key={e} onClick={() => post({ emoji: e })}>{e}</button>)}</span>
          <form className="row" onSubmit={e => { e.preventDefault(); if (text.trim()) post({ text }) }}>
            <input maxLength={200} placeholder="leave a note" value={text} onChange={e => setText(e.target.value)} />
          </form>
        </>
      )}
    </div>
  )
}
