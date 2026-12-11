import { existsSync, readdirSync } from "node:fs"
import { expect, it } from "vitest"
import en from "@/client/i18n/en"
import { LIVE } from "@/client/vector"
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

