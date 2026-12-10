"use client"

import { useEffect, useRef, useState } from "react"
import { api } from "@/client/api"
import { signIn } from "@/client/store"
import type { User } from "@/shared/types"
import "./Login.css"

const GOOGLE_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID
type Session = { token: string; user: User }

export default function Login() {
  const [mode, setMode] = useState<"login" | "register">("login")
  const [form, setForm] = useState({ email: "", password: "", username: "" })
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const google = useRef<HTMLDivElement>(null)

  async function send(path: string, body: unknown) {
    setBusy(true)
    setError("")
    try {
      signIn(await api<Session>(path, body))
    } catch (e) {
      setError(e instanceof Error && e.name !== "TimeoutError" ? e.message : "Can't reach the server")
    }
    setBusy(false)
  }

  // Google's button, on the web only (it needs a script from Google).
  useEffect(() => {
    if (!GOOGLE_ID) return
    const script = Object.assign(document.createElement("script"), { src: "https://accounts.google.com/gsi/client", async: true })
    script.onload = () => {
      const id = (window as any).google.accounts.id
      id.initialize({ client_id: GOOGLE_ID, callback: (r: { credential: string }) => send("/auth/google", { credential: r.credential }) })
      id.renderButton(google.current, { theme: "filled_black", size: "large", width: 300 })
    }
    document.head.append(script)
    return () => script.remove()
  }, [])

  const field = (name: keyof typeof form, type = "text") => (
    <input type={type} placeholder={name} value={form[name]} autoComplete={name === "password" ? "current-password" : name}
      onChange={e => setForm({ ...form, [name]: e.target.value })} />
  )

  return (
    <form className="login" onSubmit={e => { e.preventDefault(); send(`/auth/${mode}`, form) }}>
      <div className="brand boot"><span className="mark" />TASK OPS <span className="dim">// v2</span></div>
      <h2 className="head boot" style={{ "--i": 1 } as React.CSSProperties}>
        <span>{mode === "login" ? "sign in" : "register"}</span>
        <button type="button" className="cmd" onClick={() => setMode(mode === "login" ? "register" : "login")}>
          [ {mode === "login" ? "register" : "sign in"} ]
        </button>
      </h2>
      {mode === "register" && field("username")}
      {field("email", "email")}
      {field("password", "password")}
      {error && <p className="alert">! {error}</p>}
      <button className="cmd boot" data-tone="accent" type="submit" disabled={busy} style={{ "--i": 2 } as React.CSSProperties}>
        {busy ? "[ ... ]" : `[ ${mode === "login" ? "sign in" : "create account"} ] ↵`}
      </button>
      {GOOGLE_ID && <div ref={google} />}
    </form>
  )
}
