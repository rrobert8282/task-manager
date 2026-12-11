import { beforeEach, expect, it, vi } from "vitest"
import { colors, PALETTES } from "@/client/look"
import { CATALOG } from "@/shared/catalog"

const lum = (c: number[]) => {
  const [r, g, b] = c.map(v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: number[], b: number[]) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05) }

it("has a dark and a light version of every palette in the store", () => {
  for (const { key } of CATALOG.filter(i => i.kind === "palette")) expect(Object.keys(PALETTES[key])).toEqual(["dark", "light"])
})

it("keeps the original colours at brightness 50", () => {
  expect(colors("gtfo", { mode: "dark", ui: 50 })).toEqual({ bg: [5, 6, 5], fg: [214, 218, 210], accent: [232, 163, 61], alert: [226, 78, 60] })
})

it.each(Object.keys(PALETTES))("%s reads well in both modes", key => {
  for (const mode of ["dark", "light"] as const) {
    const { bg, fg, accent, alert } = colors(key, { mode, ui: 50 })
    expect(contrast(fg, bg)).toBeGreaterThan(7)
    expect(contrast(accent, bg)).toBeGreaterThan(4.5)
    expect(contrast(alert, bg)).toBeGreaterThan(4.5)
  }
})

it("fades the UI below 50 and raises its contrast above", () => {
  for (const mode of ["dark", "light"] as const) {
    const [low, mid, high] = [0, 50, 100].map(ui => colors("ice", { mode, ui }))
    expect(contrast(low.fg, low.bg)).toBeLessThan(contrast(mid.fg, mid.bg))
    expect(contrast(high.fg, high.bg)).toBeGreaterThan(contrast(mid.fg, mid.bg))
    expect(contrast(low.fg, low.bg)).toBeGreaterThan(1.5) // still there at 0
  }
})

// settings.ts keeps its state in the module, so each test loads a fresh copy.
const fresh = async (saved: unknown, languages = ["en-US"]) => {
  vi.resetModules()
  vi.stubGlobal("navigator", { languages })
  vi.stubGlobal("localStorage", { getItem: () => (typeof saved === "string" ? saved : JSON.stringify(saved)), setItem: vi.fn() })
  return import("@/client/settings")
}
beforeEach(() => { vi.unstubAllGlobals() })

it("starts in the device's language, dark, at brightness 50", async () => {
  expect((await fresh(null, ["es-MX", "en"])).getSettings()).toEqual({ lang: "es", mode: "dark", ui: 50, scene: 50 })
  expect((await fresh(null, ["fr-FR"])).getSettings().lang).toBe("en")
})

it("ignores saved values it does not know", async () => {
  const bad = await fresh({ lang: "constructor", mode: "neon", ui: 500, scene: "100" })
  expect(bad.getSettings()).toEqual({ lang: "en", mode: "dark", ui: 50, scene: 50 })
  expect((await fresh("{not json")).getSettings().mode).toBe("dark")
  expect((await fresh({ lang: "es", mode: "light", ui: 0, scene: 100 })).getSettings()).toEqual({ lang: "es", mode: "light", ui: 0, scene: 100 })
})

it("saves a change", async () => {
  const s = await fresh(null)
  s.setSettings({ scene: 80 })
  expect(s.getSettings().scene).toBe(80)
  expect(localStorage.setItem).toHaveBeenCalledWith("task-manager-settings", expect.stringContaining('"scene":80'))
})
