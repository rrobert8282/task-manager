import type { Mode, Settings } from "./settings"

// The colours on screen: the equipped palette (a store item) in its dark or light version,
// with the UI brightness applied. They go on <html> as CSS variables ("r,g,b" triplets),
// which the HUD's CSS and the gtfo-engine canvases both read.
type Rgb = number[]
type Colors = [bg: string, fg: string, accent: string, alert: string]

export const PALETTES: Record<string, Record<Mode, Colors>> = {
  gtfo: { dark: ["#050605", "#d6dad2", "#e8a33d", "#e24e3c"], light: ["#f1eee6", "#1c1e1a", "#9a5a00", "#b8321f"] },
  ice: { dark: ["#04070a", "#cddee8", "#5cc8ff", "#ff6878"], light: ["#eaf1f5", "#13222e", "#006b9e", "#b8283f"] },
  mono: { dark: ["#000000", "#e4e4e4", "#ffffff", "#ff5a5a"], light: ["#f5f5f5", "#141414", "#000000", "#c41e1e"] },
  signal: { dark: ["#030604", "#c8e0cc", "#6eff96", "#ff7850"], light: ["#ebf3ec", "#15281a", "#007535", "#b84414"] },
  violet: { dark: ["#07050b", "#ded6ec", "#ba8cff", "#ff6e8c"], light: ["#f2eff7", "#231a33", "#6a35c4", "#b8285a"] },
}

export const rgb = (hex: string): Rgb => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
export const mix = (a: Rgb, b: Rgb, t: number): Rgb => a.map((v, i) => Math.round(v + (b[i] - v) * t))

// Brightness 50 leaves a colour as it is. Lower fades it into the background,
// higher pushes it to full contrast: white on dark, black on light.
export function brighten(c: Rgb, bg: Rgb, mode: Mode, brightness: number) {
  const k = brightness / 50 - 1
  return k < 0 ? mix(c, bg, -k * 0.7) : mix(c, mode === "dark" ? [255, 255, 255] : [0, 0, 0], k * 0.6)
}

export function colors(palette: string, { mode, ui }: Pick<Settings, "mode" | "ui">) {
  const [bg, ...inks] = (PALETTES[palette] ?? PALETTES.gtfo)[mode].map(rgb)
  const [fg, accent, alert] = inks.map(c => brighten(c, bg, mode, ui))
  return { bg, fg, accent, alert }
}

const KEY = "task-manager-look"

// Also saved, so app/layout.tsx can put it back before the first paint.
export function applyLook(palette: string, settings: Settings) {
  const { bg, fg, accent, alert } = colors(palette, settings)
  const root = document.documentElement
  root.style.cssText = `--bg:rgb(${bg});--fg-rgb:${fg};--accent-rgb:${accent};--alert-rgb:${alert};color-scheme:${settings.mode}`
  root.lang = settings.lang
  root.dataset.mode = settings.mode
  root.dataset.theme = palette // set even when unchanged: gtfo-engine canvases re-read their colours on it
  try { localStorage.setItem(KEY, JSON.stringify({ css: root.style.cssText, lang: settings.lang, mode: settings.mode })) } catch {}
}

export const restoreLook =
  `try{const s=JSON.parse(localStorage.getItem("${KEY}")),r=document.documentElement;r.style.cssText=s.css;r.lang=s.lang;r.dataset.mode=s.mode}catch{}`
