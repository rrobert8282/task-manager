import { useSyncExternalStore } from "react"
import { LANGS, type Lang } from "./i18n"

// This device's preferences, in localStorage. A change re-renders in place, without a reload,
// and reaches other open tabs too. Brightness is 0..100; 50 is the original look.
export type Mode = "dark" | "light"
export type Settings = { lang: Lang; mode: Mode; ui: number; scene: number }

const KEY = "task-manager-settings"
const listeners = new Set<() => void>()
let settings: Settings | null = null
const SERVER: Settings = { lang: "en", mode: "dark", ui: 50, scene: 50 } // prerender only

const brightness = (v: unknown) => (typeof v === "number" && v >= 0 && v <= 100 ? Math.round(v) : 50)
const known = (lang: unknown): lang is Lang => typeof lang === "string" && Object.hasOwn(LANGS, lang)
const deviceLang = () => (navigator.languages ?? [navigator.language]).map(l => l.slice(0, 2)).find(known)

// Saved values are checked, so a bad or old entry falls back to the defaults.
function load(): Settings {
  let saved: Partial<Settings> = {}
  try { saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {} } catch {}
  return {
    lang: known(saved.lang) ? saved.lang : deviceLang() ?? "en",
    mode: saved.mode === "light" ? "light" : "dark",
    ui: brightness(saved.ui),
    scene: brightness(saved.scene),
  }
}

const notify = () => listeners.forEach(fn => fn())

export const getSettings = () => (settings ??= load())

export function setSettings(patch: Partial<Settings>) {
  settings = { ...getSettings(), ...patch }
  try { localStorage.setItem(KEY, JSON.stringify(settings)) } catch {}
  notify()
}

function subscribe(fn: () => void) {
  if (!listeners.size) addEventListener("storage", fromOtherTab)
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
    if (!listeners.size) removeEventListener("storage", fromOtherTab)
  }
}

function fromOtherTab(e: StorageEvent) {
  if (e.key !== KEY) return
  settings = load()
  notify()
}

export const useSettings = () => useSyncExternalStore(subscribe, getSettings, () => SERVER)
export const useT = () => LANGS[useSettings().lang]
