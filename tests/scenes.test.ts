import { readdirSync } from "node:fs"
import { expect, it } from "vitest"
import { canvas } from "@/scripts/scenes/lib.mjs"

const frame = (scene: any, t: number) => { const c = canvas(); scene.draw(t, c); return c.bytes() as Uint8Array }

it.each(readdirSync("scripts/scenes/list"))("%s draws and loops seamlessly", async file => {
  const scene = await import(`@/scripts/scenes/list/${file}`)
  const start = frame(scene, 0), end = frame(scene, 1 - 1e-9)
  expect(start.some(v => v > 0)).toBe(true)
  expect(end.every((v, i) => Math.abs(v - start[i]) <= 1)).toBe(true)
})
