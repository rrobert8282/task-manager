"use client"

import { Capacitor } from "@capacitor/core"
import { useEffect, useRef, useState } from "react"
import { api } from "@/client/api"
import { signIn } from "@/client/store"
import type { User } from "@/shared/types"
import "./Login.css"

const GOOGLE_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID
type Session = { token: string; user: User }

// Android: Google blocks its web button inside apps, so the app asks the system instead.
// The ID token it returns is checked by the server like the web one.
async function nativeGoogle() {
  const { SocialLogin } = await import("@capgo/capacitor-social-login")
  await SocialLogin.initialize({ google: { webClientId: GOOGLE_ID } })
  const { result } = await SocialLogin.login({ provider: "google", options: {} })
  const credential = "idToken" in result ? result.idToken : null
  if (!credential) throw new Error("Google sign-in was cancelled")
  return credential
}

export default function Login() {
  const [mode, setMode] = useState<"login" | "register">("login")
  const [form, setForm] = useState({ email: "", password: "", username: "" })
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const google = useRef<HTMLDivElement>(null)

  async function send(path: string, body: unknown | (() => Promise<unknown>)) {
    setBusy(true)
    setError("")
    try {
      signIn(await api<Session>(path, typeof body === "function" ? await body() : body))
    } catch (e) {
      setError(e instanceof Error && e.name !== "TimeoutError" ? e.message : "Can't reach the server")
    }
    setBusy(false)
  }

  // Google's button on the web (it needs a script from Google).
  const native = Capacitor.isNativePlatform()
  useEffect(() => {
    if (!GOOGLE_ID || native) return
    const script = Object.assign(document.createElement("script"), { src: "https://accounts.google.com/gsi/client?hl=en", async: true })
    script.onload = () => {
      const id = (window as any).google.accounts.id
      id.initialize({ client_id: GOOGLE_ID, callback: (r: { credential: string }) => send("/auth/google", { credential: r.credential }) })
      id.renderButton(google.current, { theme: "filled_black", size: "large", shape: "rectangular", text: "continue_with", logo_alignment: "left", width: Math.min(400, google.current!.clientWidth) })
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
      {GOOGLE_ID && <p className="or dim">// or</p>}
      {GOOGLE_ID && !native && <div ref={google} />}
      {GOOGLE_ID && native && (
        <button type="button" className="cmd google" disabled={busy}
          onClick={() => send("/auth/google", async () => ({ credential: await nativeGoogle() }))}>[ G ] continue with google</button>
      )}
    </form>
  )
}
