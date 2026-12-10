// Desert at night: layered dunes, sand blowing off the crests, a low moon.
import { H, TAU, W, rng, stars, wrap } from "../lib.mjs"

export const frames = 144

export function draw(t, c) {
  stars(c, t, { count: 130, seed: 81, bright: 0.45, bottom: 0.55 })
  c.disc(W * 0.24, H * 0.24, 14, (dx, dy) => 0.55 + 0.2 * Math.sin(dx * 6 - dy * 4))
  for (let k = 0; k < 5; k++) c.dot(W * 0.24, H * 0.24, 16 + k * 7, 0.04 * (5 - k) / 5)

  const rand = rng(82)
  for (const [base, amp, freq, v] of [[0.62, 0.06, 1.5, 0.12], [0.74, 0.08, 1.1, 0.2], [0.88, 0.1, 0.8, 0.3]]) {
    const crest = i => H * (base - amp * Math.sin(TAU * (i / W * freq) + base * 7))
    for (let i = 0; i < W; i++) {
      const y = crest(i), slope = crest(i + 1) - y
      c.dot(i, y, 1.4, v * 1.6)                                          // lit crest line
      for (let j = Math.round(y) + 1; j < H; j++) c.set(i, j, v * (slope > 0 ? 0.6 : 0.25)) // windward side lit
    }
    for (let k = 0; k < 60; k++) {                                     // sand blowing along the crest, one screen per loop
      const x = wrap(rand() * W + W * t, W), y = crest(x) - rand() * 6
      c.dot(x, y, 1.2, 0.3 + 0.5 * rand())
    }
  }
}
