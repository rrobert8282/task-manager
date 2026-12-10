"use client"

import { useEffect, useState } from "react"
import { getState, signOut, type Status } from "@/client/store"
import StatusTag from "../StatusTag"
import "./TopBar.css"

type Props = { user: string; coins?: number; status: Status; pending: number; overdue: boolean; onStore: () => void }

export default function TopBar({ user, coins, status, pending, overdue, onStore }: Props) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  function exit() {
    const n = getState().outbox.length
    if (!n || confirm(`${n} change(s) are not synced yet and will be lost. Sign out?`)) signOut()
  }

  return (
    <header className="topbar boot">
      <div className="brand">
        <span className="mark" data-alert={overdue || undefined} />TASK OPS <span className="dim">// {user}</span>
      </div>
      <div className="status">
        <span className="clock num"><span className="dim">DATE //</span> {now.toLocaleDateString("en-CA").replaceAll("-", ".")}</span>
        <span className="clock num"><span className="dim">TIME //</span> {now.toLocaleTimeString("en-GB")}</span>
        <span className="num"><span className="dim">C //</span> <span className="accent">{coins ?? "--"}</span></span>
        <StatusTag status={status}>{pending ? `${pending} queued` : status}</StatusTag>
        <button className="cmd" onClick={onStore}>[ store ]</button>
        <button className="cmd" onClick={exit}>[ exit ]</button>
      </div>
    </header>
  )
}
