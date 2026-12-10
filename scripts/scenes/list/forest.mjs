// Pine forest at night: moon, mist drifting, fireflies, a few falling leaves.
import { H, TAU, W, rng, stars, wrap } from "../lib.mjs"

export const frames = 192

// A pine drawn as an outline of stacked tiers, with a faint fill.
function pine(c, x, base, h, v, sway) {
  const tiers = 5
  for (let s = 0; s < h; s += 1) {
    const f = s / h, tier = (f * tiers) % 1
    const half = h * 0.26 * (1 - f) * (0.55 + 0.45 * (1 - tier))
    const lean = sway * f * f, y = Math.round(base - s)
    c.add(Math.round(x - half + lean), y, v)
    c.add(Math.round(x + half + lean), y, v)
    for (let i = -half + 2; i < half - 1; i += 2) c.add(Math.round(x + i + lean), y, v * 0.12)
  }
  for (let s = 0; s < h * 0.08; s++) c.add(Math.round(x), Math.round(base + s), v * 0.6) // trunk
}

export function draw(t, c) {
  stars(c, t, { count: 60, seed: 51, bright: 0.35, bottom: 0.45 })
  for (let k = 0; k < 6; k++) c.dot(W * 0.74, H * 0.18, 9 + k * 6, 0.06 * (6 - k) / 6)
  c.disc(W * 0.74, H * 0.18, 10, (dx, dy) => 0.75 + 0.15 * Math.sin(dx * 9 + dy * 5))

  const rand = rng(52)
  for (const [count, base, height, v] of [[9, 0.74, 0.26, 0.35], [6, 0.86, 0.38, 0.6], [4, 1.0, 0.58, 0.9]]) {
    for (let k = 0; k < count; k++) {
      const x = (k + rand() * 0.6) / count * W, h = H * height * (0.7 + rand() * 0.5)
      pine(c, x, H * base, h, v, 3 * Math.sin(TAU * (t + rand())))
    }
  }
  for (let i = 0; i < W; i += 2) {                                    // mist band drifting across
    const y = H * 0.78 + 6 * Math.sin(TAU * (i / W * 2 - t))
    c.dot(i, y, 5, 0.03 * (1 + Math.sin(TAU * (i / W * 3 + t))))
  }
  for (let k = 0; k < 24; k++) {                                      // fireflies wander and blink
    const x0 = rand() * W, y0 = H * (0.55 + rand() * 0.4), ph = rand(), a = 6 + rand() * 14
    const x = x0 + a * Math.sin(TAU * (t + ph)), y = y0 + a * 0.6 * Math.sin(TAU * (2 * t + ph))
    const blink = Math.max(0, Math.sin(TAU * (t * 4 + ph * 3)))
    c.dot(x, y, 1.4, 1.1 * blink ** 2)
  }
  for (let k = 0; k < 8; k++) {                                       // leaves fall one screen per loop
    const x = rand() * W, y = wrap(rand() * H + H * t, H)
    c.dot(x + 10 * Math.sin(TAU * (t * 3 + k)), y, 1, 0.45)
  }
}
