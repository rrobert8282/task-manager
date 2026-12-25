"use client"

import { Capacitor } from "@capacitor/core"
import { useEffect, useRef, useState } from "react"
import { api } from "@/client/api"
import { problem } from "@/client/i18n"
import { useSettings, useT } from "@/client/settings"
import { today } from "@/client/outbox"
import { signIn } from "@/client/store"
import type { User } from "@/shared/types"
import Basics from "./Basics"
import Mark, { useNow } from "./Mark"
import "./Login.css"

const GOOGLE_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID
const DEMO = process.env.NEXT_PUBLIC_DEMO === "1" // the public demo: no real accounts (server/demo.ts)
type Session = { token: string; user: User }

const FIELDS = {
  login: ["email", "password"],
  register: ["username", "email", "password"],
  forgot: ["email"],
  reset: ["password"],
} as const

// The link in the reset email is /#reset=<token>. What follows # never reaches a server or its logs.
export const resetToken = () => new URLSearchParams(location.hash.slice(1)).get("reset")

// Android: Google blocks its web button inside apps, so the app asks the system instead.
// The ID token it returns is checked by the server like the web one.
async function nativeGoogle() {
  const { SocialLogin } = await import("@capgo/capacitor-social-login")
  await SocialLogin.initialize({ google: { webClientId: GOOGLE_ID } })
  const { result } = await SocialLogin.login({ provider: "google", options: {} })
  const credential = "idToken" in result ? result.idToken : null
  if (!credential) throw new Error("google_cancelled")
  return credential
}

export default function Login() {
  const [mode, setMode] = useState<keyof typeof FIELDS>(resetToken() ? "reset" : "login")
  const [form, setForm] = useState({ email: "", password: "", username: "" })
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const google = useRef<HTMLDivElement>(null)
  const { lang, mode: look } = useSettings()
  const t = useT()
  const now = useNow()

  const titles = { login: t.login.signIn, register: t.login.register, forgot: t.login.forgot, reset: t.login.newPassword }
  const actions = { login: t.login.signIn, register: t.login.create, forgot: t.login.sendLink, reset: t.login.save }
  const choosing = mode === "register" || mode === "reset" // a new password, not the current one

  async function run(job: () => Promise<void>) {
    setBusy(true)
    setError(null)
    await job().catch(setError)
    setBusy(false)
  }

  async function enter(path: string, body: unknown) {
    const session = await api<Session>(path, body)
    history.replaceState(null, "", "/") // drops a used reset link
    signIn(session)
  }

  const submit = () => run(async () => {
    if (mode !== "forgot") return enter(`/auth/${mode}`, { ...form, token: resetToken() })
    await api("/auth/forgot", { email: form.email })
    setSent(true)
  })

  function go(to: typeof mode) {
    if (mode === "reset") return location.assign("/") // leaves the link, back to the app if signed in
    setMode(to)
    setError(null)
    setSent(false)
  }

  // Google's button on the web (it needs a script from Google), drawn again in the current language and mode.
  const native = Capacitor.isNativePlatform()
  const [gsi, setGsi] = useState(false)
  useEffect(() => {
    if (!GOOGLE_ID || native) return
    const script = Object.assign(document.createElement("script"), { src: "https://accounts.google.com/gsi/client", async: true })
    script.onload = () => {
      (window as any).google.accounts.id.initialize({ client_id: GOOGLE_ID, callback: (r: { credential: string }) => run(() => enter("/auth/google", { credential: r.credential })) })
      setGsi(true)
    }
    document.head.append(script)
    return () => script.remove()
  }, [])
  useEffect(() => {
    if (!gsi || !google.current) return
    google.current.replaceChildren()
    ;(window as any).google.accounts.id.renderButton(google.current, {
      theme: look === "dark" ? "filled_black" : "outline", size: "large", shape: "rectangular", text: "continue_with",
      logo_alignment: "left", locale: lang, width: Math.min(400, google.current.clientWidth),
    })
  }, [gsi, lang, look])

  const field = (name: keyof typeof form) => (
    <input key={name} type={name === "username" ? "text" : name} name={name} placeholder={t.login[name]} value={form[name]}
      autoComplete={name !== "password" ? name : choosing ? "new-password" : "current-password"}
      onChange={e => setForm({ ...form, [name]: e.target.value })} />
  )

  if (DEMO) return (
    <form className="login" onSubmit={e => { e.preventDefault(); run(() => enter("/demo", { lang, today: today() })) }}>
      <div className="brand boot"><Mark now={now} />TASK OPS <span className="dim">// v2</span></div>
      <h2 className="head boot" style={{ "--i": 1 } as React.CSSProperties}><span>{t.login.demo}</span></h2>
      <p className="dim boot" style={{ "--i": 2 } as React.CSSProperties}>{t.login.demoBody}</p>
      {error != null && <p className="alert" role="alert">! {problem(t, error)}</p>}
      <button className="cmd boot" data-tone="accent" type="submit" disabled={busy} style={{ "--i": 3 } as React.CSSProperties}>
        {busy ? "[ ... ]" : `[ ${t.login.demoStart} ] ↵`}
      </button>
      <Basics />
    </form>
  )

  return (
    <form className="login" onSubmit={e => { e.preventDefault(); submit() }}>
      <div className="brand boot"><Mark now={now} />TASK OPS <span className="dim">// v2</span></div>
      <h2 className="head boot" style={{ "--i": 1 } as React.CSSProperties}>
        <span>{titles[mode]}</span>
        <button type="button" className="cmd" onClick={() => go(mode === "login" ? "register" : "login")}>
          [ {mode === "login" ? t.login.register : t.login.signIn} ]
        </button>
      </h2>
      {FIELDS[mode].map(field)}
      {choosing && <p className="dim">{t.login.passwordHint}</p>}
      {sent && <p className="accent" role="status">{t.login.linkSent}</p>}
      {error != null && <p className="alert" role="alert">! {problem(t, error)}</p>}
      <button className="cmd boot" data-tone="accent" type="submit" disabled={busy} style={{ "--i": 2 } as React.CSSProperties}>
        {busy ? "[ ... ]" : `[ ${actions[mode]} ] ↵`}
      </button>
      {mode === "login" && <button type="button" className="cmd" onClick={() => go("forgot")}>{t.login.forgot}</button>}
      <Basics />
      {GOOGLE_ID && <p className="or dim">{t.login.or}</p>}
      {GOOGLE_ID && !native && <div ref={google} />}
      {GOOGLE_ID && native && (
        <button type="button" className="cmd google" disabled={busy}
          onClick={() => run(async () => enter("/auth/google", { credential: await nativeGoogle() }))}>[ G ] {t.login.google}</button>
      )}
    </form>
  )
}
