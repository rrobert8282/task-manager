// A campfire: flickering flames, sparks rising, warm light on the ground.
import { H, TAU, W, rng, wrap } from "../lib.mjs"

export const frames = 144

export function draw(t, c) {
  const cx = W * 0.6, base = H * 0.8
  for (let k = 0; k < 10; k++) c.dot(cx, base, 20 + k * 12, 0.03 * (10 - k) / 10 * (1 + 0.15 * Math.sin(TAU * t * 9)))
  for (let i = 0; i < W; i += 2) c.dot(i, base + 14, 1.5, 0.25 * Math.exp(-(((i - cx) / 140) ** 2)))

  // flames: tongues whose height and sway beat at whole multiples of the loop
  for (let k = 0; k < 9; k++) {
    const x0 = cx + (k - 4) * 6, h = 46 + 26 * Math.sin(TAU * (t * (3 + (k % 3)) + k * 0.37)) * (1 - Math.abs(k - 4) / 6)
    for (let s = 0; s < h; s += 1) {
      const f = s / h, sway = 6 * f * Math.sin(TAU * (t * 5 + k * 0.2) - f * 3)
      c.dot(x0 * (1 - f * 0.6) + cx * f * 0.6 + sway, base - s, 3.2 * (1 - f) + 0.6, 0.4 * (1 - f) ** 0.7)
    }
  }
  for (const [x1, y1, x2, y2] of [[-40, 6, 40, 14], [-36, 14, 38, 4]]) c.line(cx + x1, base + y1, cx + x2, base + y2, 2.4, 0.5) // logs

  const rand = rng(102)
  for (let k = 0; k < 40; k++) {                                       // sparks rise and fade, one or two trips per loop
    const ph = rand(), trips = 1 + Math.floor(rand() * 2), f = wrap(t * trips + ph, 1)
    const x = cx + (rand() - 0.5) * 30 + 20 * f * Math.sin(TAU * (f * 2 + rand())), y = base - 20 - f * H * 0.7
    c.dot(x, y, 1.3, 1.1 * (1 - f))
  }
}
