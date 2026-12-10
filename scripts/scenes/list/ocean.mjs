// Two jellyfish pulsing in the dark, marine snow falling.
import { H, TAU, W, rng } from "../lib.mjs"

export const frames = 144

function jelly(c, t, { cx, cy, r, dim, seed }) {
  const pulse = Math.sin(TAU * (t * 3 + seed))           // 3 beats per loop
  const rx = r * (1 + 0.1 * pulse), ry = r * 0.72 * (1 - 0.12 * pulse)
  const y = cy + r * 0.25 * Math.sin(TAU * (t + seed))   // slow bob
  for (let j = Math.floor(y - ry - 2); j <= y + r * 0.2; j++) for (let i = Math.floor(cx - rx - 2); i <= cx + rx + 2; i++) {
    const dx = (i - cx) / rx, dy = (j - y) / ry, d = Math.hypot(dx, dy)
    const skirt = j > y ? 0.16 * (1 + Math.sin(dx * 14 + TAU * t * 3)) * 0.5 : 0
    if (d > 1.02 || j > y + ry * skirt + 1) continue
    const rim = Math.exp(-(((1 - d) * 7) ** 2))
    const organs = 0.35 * Math.exp(-(((d - 0.42) * 9) ** 2)) * (0.6 + 0.4 * Math.cos(Math.atan2(dy, dx) * 4))
    c.add(i, j, dim * (0.22 + 0.9 * rim + organs))
  }
  for (let k = 0; k < 9; k++) {                          // tentacles
    const x0 = cx + rx * 0.85 * (k / 8 * 2 - 1), len = r * (1.9 + 0.5 * Math.sin(k * 1.7))
    for (let s = 0; s < len; s += 1.5) {
      const f = s / len, sway = r * 0.18 * f * Math.sin(TAU * (t * 3 + seed) - f * 4 + k)
      c.dot(x0 * (1 - 0.15 * f) + cx * 0.15 * f + sway, y + ry * 0.1 + s, 1.8, dim * 0.38 * (1 - f))
    }
  }
  for (let k = 0; k < 3; k++) {                          // oral arms
    for (let s = 0; s < r * 1.3; s += 1.2) {
      const f = s / (r * 1.3), x = cx + (k - 1) * r * 0.16 + r * 0.12 * Math.sin(TAU * (t * 3 + seed) - f * 6 + k * 2)
      c.dot(x, y + ry * 0.15 + s, 2.6, dim * 0.3 * (1 - f * 0.7))
    }
  }
}

export function draw(t, c) {
  const rand = rng(7)
  for (let k = 0; k < 90; k++) {                         // marine snow, one screen per loop
    const x = rand() * W, y0 = rand() * H, speed = 1 + Math.floor(rand() * 2)
    c.dot(x + 3 * Math.sin(TAU * (t * 2 + rand())), (y0 + speed * H * t) % H, 1.6, 0.15 + rand() * 0.35)
  }
  jelly(c, t, { cx: W * 0.3, cy: H * 0.2, r: 40, dim: 0.5, seed: 0.37 })
  jelly(c, t, { cx: W * 0.66, cy: H * 0.3, r: 78, dim: 1, seed: 0 })
}
