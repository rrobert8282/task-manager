"use client"

import { useState, type FormEvent } from "react"
import { api } from "@/client/api"
import { problem } from "@/client/i18n"
import { useT } from "@/client/settings"
import { signOut } from "@/client/store"
import type { User } from "@/shared/types"

// Asks for the password first, or for the email on accounts that only use Google.
export default function DeleteAccount({ user }: { user: User }) {
  const [open, setOpen] = useState(false)
  const [confirm, setConfirm] = useState("")
  const [error, setError] = useState<unknown>(null)
  const t = useT()

  async function submit(e: FormEvent) {
    e.preventDefault()
    try {
      await api("/account", { confirm }, "DELETE")
      signOut()
    } catch (e) {
      setError(e)
    }
  }

  if (!open) return <button className="cmd" data-tone="alert" onClick={() => setOpen(true)}>[ {t.settings.deleteAccount} ]</button>

  return (
    <form onSubmit={submit}>
      <h3 className="head">{t.settings.deleteAccount}</h3>
      <p className="dim">{t.settings.deleteWarning}</p>
      <input type={user.has_password ? "password" : "email"} autoComplete="off" autoFocus value={confirm}
        placeholder={user.has_password ? t.settings.confirmPassword : t.settings.confirmEmail}
        onChange={e => setConfirm(e.target.value)} />
      {error != null && <p className="alert" role="alert">! {problem(t, error)}</p>}
      <button className="cmd" data-tone="alert" type="submit">[ {t.settings.deleteForever} ]</button>
      <button className="cmd" type="button" onClick={() => setOpen(false)}>[ {t.settings.cancel} ]</button>
    </form>
  )
}
