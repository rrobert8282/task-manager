"use client"

import { LANGS, type Lang } from "@/client/i18n"
import { setSettings, useSettings, useT, type Mode } from "@/client/settings"
import "./Basics.css"

const MODES: Mode[] = ["dark", "light"]

// Language and light/dark: in the settings panel and on the sign-in screen.
export default function Basics() {
  const { lang, mode } = useSettings()
  const t = useT()
  return (
    <div className="basics">
      <p role="group" aria-label={t.settings.language}>
        <span className="dim">{t.settings.language} //</span>
        {(Object.keys(LANGS) as Lang[]).map(key => (
          <button key={key} type="button" className="cmd" lang={key} aria-pressed={lang === key} onClick={() => setSettings({ lang: key })}>
            {LANGS[key].name}
          </button>
        ))}
      </p>
      <p role="group" aria-label={t.settings.mode}>
        <span className="dim">{t.settings.mode} //</span>
        {MODES.map(m => (
          <button key={m} type="button" className="cmd" aria-pressed={mode === m} onClick={() => setSettings({ mode: m })}>{t.settings[m]}</button>
        ))}
      </p>
    </div>
  )
}
