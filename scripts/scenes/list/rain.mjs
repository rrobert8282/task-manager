// Night rain over still water: slanted streaks, rings spreading where drops land.
import { H, TAU, W, rng, wrap } from "../lib.mjs"

export const frames = 144

export function draw(t, c) {
  const rand = rng(61), horizon = H * 0.62
  for (let k = 0; k < 6; k++) c.dot(W * 0.3, H * 0.2, 8 + k * 8, 0.03 * (6 - k) / 6)   // a hazy lamp
  for (let k = 0; k < 120; k++) {                                     // streaks fall 3 screens per loop
    const x0 = rand() * W, y0 = rand() * H, len = 8 + rand() * 10, v = 0.2 + rand() * 0.35
    const y = wrap(y0 + 3 * H * t, H), x = wrap(x0 - y * 0.25, W)
    if (y < horizon + 10) c.line(x, y, x + len * 0.25, y + len, 1, v * 0.5, v * 1.4)
  }
  c.hline(0, W, horizon, 1.4, 0.4)                                      // water line
  for (let k = 0; k < 26; k++) {                                     // ripples, each on its own beat
    const x = rand() * W, y = horizon + 6 + rand() * (H - horizon - 10), ph = rand(), beats = 1 + Math.floor(rand() * 3)
    const f = wrap(t * beats + ph, 1), r = 3 + f * 26
    for (let a = 0; a < TAU; a += 0.15) c.dot(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.25, 1.1, 0.5 * (1 - f))
  }
  for (let j = Math.round(horizon); j < H; j += 2)                    // the lamp's reflection, wobbling
    c.dot(W * 0.3 + 4 * Math.sin(j * 0.3 + TAU * t * 4), j, 2.4, 0.12 * (1 - (j - horizon) / (H - horizon)))
}
