"use client"

import { useT } from "@/client/settings"
import { signOut, type Status } from "@/client/store"
import Mark, { useNow } from "../Mark"
import StatusTag from "../StatusTag"
import "./TopBar.css"

type Props = { user: string; coins?: number; status: Status; pending: number; overdue: boolean; onStore: () => void; onSettings: () => void }

export default function TopBar({ user, coins, status, pending, overdue, onStore, onSettings }: Props) {
  const now = useNow()
  const t = useT().bar

  function exit() {
    if (!pending || confirm(t.unsynced(pending))) signOut()
  }

  return (
    <header className="topbar boot">
      <div className="brand">
        <Mark now={now} alert={overdue} />TASK OPS <span className="dim">// {user}</span>
      </div>
      <div className="status">
        <span className="clock num"><span className="dim">{t.date} //</span> {now.toLocaleDateString("en-CA").replaceAll("-", ".")}</span>
        <span className="clock num"><span className="dim">{t.time} //</span> {now.toLocaleTimeString("en-GB")}</span>
        <span className="num"><span className="dim">{t.coins} //</span> <span className="accent">{coins ?? "--"}</span></span>
        <StatusTag status={status}>{pending ? t.queued(pending) : t[status]}</StatusTag>
        <button className="cmd" onClick={onStore}>[ {t.store} ]</button>
        <button className="cmd" onClick={onSettings}>[ {t.settings} ]</button>
        <button className="cmd" onClick={exit}>[ {t.exit} ]</button>
      </div>
    </header>
  )
}
