// Open sea under the moon: swells rolling in, a glittering path of light.
import { H, TAU, W, rng, stars } from "../lib.mjs"

export const frames = 144

export function draw(t, c) {
  const horizon = H * 0.4
  stars(c, t, { count: 80, seed: 91, bright: 0.4, bottom: 0.38 })
  c.disc(W * 0.65, H * 0.16, 12, () => 0.85)
  for (let k = 0; k < 6; k++) c.dot(W * 0.65, H * 0.16, 14 + k * 7, 0.05 * (6 - k) / 6)
  c.hline(0, W, horizon, 1.3, 0.45)

  // rows of swell, closer rows lower, wider and brighter (a cheap perspective)
  for (let row = 0; row < 22; row++) {
    const f = row / 21, y0 = horizon + (H - horizon) * f ** 1.6, k = 0.12 / (0.25 + f)
    for (let i = 0; i < W; i += 2) {
      const crest = Math.sin(i * k + TAU * (2 * t) + row * 1.3) + 0.5 * Math.sin(i * k * 2.3 - TAU * t + row)
      if (crest > 0.85) c.dot(i, y0 + crest * 2 * f, 1 + f, 0.18 + 0.4 * f)
    }
  }
  const rand = rng(92)
  for (let k = 0; k < 90; k++) {                                       // moon glitter, flickering on the swell
    const f = rand(), y = horizon + 2 + (H - horizon) * f ** 1.4, x = W * 0.65 + (rand() - 0.5) * (10 + 60 * f)
    const on = Math.max(0, Math.sin(TAU * (t * 6 + rand())))
    c.dot(x, y, 1.4, on * (1.1 - f * 0.4))
  }
}
