import { existsSync, readdirSync } from "node:fs"
import { expect, it } from "vitest"
import en from "@/client/i18n/en"
import es from "@/client/i18n/es"
import { LIVE, area } from "@/client/vector"
import { CATALOG } from "@/shared/catalog"
import { canvas } from "@/scripts/scenes/lib.mjs"

const frame = (scene: any, t: number) => { const c = canvas(); scene.draw(t, c); return c.bytes() as Uint8Array }

it.each(readdirSync("scripts/scenes/list"))("%s draws and loops seamlessly", async file => {
  const scene = await import(`@/scripts/scenes/list/${file}`)
  const start = frame(scene, 0), end = frame(scene, 1 - 1e-9)
  expect(start.some(v => v > 0)).toBe(true)
  expect(end.every((v, i) => Math.abs(v - start[i]) <= 1)).toBe(true)
})

it("gives every scene its ASCII file or vector drawer, as the catalog says", () => {
  for (const { key, colors, style } of CATALOG.filter(i => i.colors)) {
    expect(existsSync(`public/scenes/${key}.asca`)).toBe(style !== "vector")
    expect(key in LIVE).toBe(!!style)
  }
})

it.each(Object.keys(LIVE))("%s vector scene draws for a few seconds", key => {
  let strokes = 0
  const ctx = new Proxy({} as any, { get: (t, k) => k in t ? t[k] : () => { if (k === "lineTo") strokes++; return { width: 0 } } })
  const draw = LIVE[key]({ fg: "200, 200, 200", accent: "255, 160, 60" }, en.scene)
  for (let i = 0; i < 150; i++) draw({ ctx, w: 1200, h: 800, dpr: 1, hair: 1, t: i / 30, dt: 1 / 30, palette: {} as any }, 1 / 30)
  expect(strokes).toBeGreaterThan(1000)
})

// The canvas only covers area(): anything drawn on screen but outside it would be cut off.
it.each(Object.keys(LIVE))("%s draws only inside its area", key => {
  for (const [w, h] of [[1440, 900], [1000, 800], [900, 1000], [1920, 1080]]) for (const words of [en.scene, es.scene]) {
    const box = area(key, w, h), outside: number[][] = []
    const at = (x: number, y: number) => {
      const onScreen = x >= 0 && x <= w && y >= 0 && y <= h
      if (onScreen && (x < box.x || x > box.x + box.w || y < box.y || y > box.y + box.h)) outside.push([x, y])
    }
    const ctx = new Proxy({} as any, { get: (t, k) => k in t ? t[k] : (...a: any[]) => {
      if (k === "moveTo" || k === "lineTo" || k === "fillRect" || k === "arc") at(a[0], a[1])
      if (k === "fillText") { // monospace: 0.6 of the font size per letter
        const width = a[0].length * 0.6 * parseFloat(t.font.match(/(\d+)px/)[1]), left = t.textAlign === "right" ? a[1] - width : a[1]
        at(left, a[2])
        at(left + width, a[2])
      }
      return { width: 0 }
    } })
    const draw = LIVE[key]({ fg: "200, 200, 200", accent: "255, 160, 60" }, words)
    for (let i = 0; i < 40 * 15; i++) draw({ ctx, w, h, dpr: 1, hair: 1, t: i / 15, dt: 1 / 15, palette: {} as any }, 1 / 15) // every label
    expect(outside, `${w}x${h}`).toEqual([])
  }
}, 30_000)
