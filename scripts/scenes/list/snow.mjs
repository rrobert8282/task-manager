// Snow falling on layered mountains with pines.
import { H, TAU, W, rng, stars, wrap } from "../lib.mjs"

export const frames = 192

export function draw(t, c) {
  stars(c, t, { count: 40, seed: 71, bright: 0.25, bottom: 0.35 })
  for (const [base, amp, v, f1, f2] of [[0.5, 0.14, 0.14, 0.012, 0.031], [0.66, 0.1, 0.24, 0.02, 0.05], [0.82, 0.07, 0.34, 0.03, 0.07]]) {
    for (let i = 0; i < W; i++) {
      const ridge = H * (base - amp * (0.6 * Math.sin(i * f1 + base * 9) + 0.4 * Math.sin(i * f2)))
      c.dot(i, ridge, 1.3, v * 1.5)                                  // snowy edge
      for (let j = Math.round(ridge) + 1; j < H; j++) c.set(i, j, v * 0.35)
    }
  }
  const rand = rng(72)
  for (let k = 0; k < 16; k++) {                                     // pines on the near slope
    const x = rand() * W, base = H * (0.9 + rand() * 0.08), h = 20 + rand() * 30
    for (let s = 0; s < h; s++) {
      const half = (1 - s / h) * h * 0.25
      c.add(Math.round(x - half), Math.round(base - s), 0.5)
      c.add(Math.round(x + half), Math.round(base - s), 0.5)
    }
  }
  for (const [count, speed, size, v] of [[110, 1, 1, 0.55], [50, 2, 1.5, 0.9]]) {  // two layers of flakes
    for (let k = 0; k < count; k++) {
      const x0 = rand() * W, y0 = rand() * H, ph = rand()
      c.dot(x0 + 8 * Math.sin(TAU * (t * 2 * speed + ph)), wrap(y0 + speed * H * t, H), size, v)
    }
  }
}
