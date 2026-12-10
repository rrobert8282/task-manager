// Aurora curtains drifting over a mountain ridge.
import { H, TAU, W, stars } from "../lib.mjs"

export const frames = 144

export function draw(t, c) {
  stars(c, t, { count: 70, seed: 5, bright: 0.4, bottom: 0.6 })
  for (let i = 0; i < W; i++) {
    const u = i / W
    for (const [amp, freq, speed, phase, top] of [[1, 3, 1, 0, 0.18], [0.7, 5, -2, 1.3, 0.3], [0.5, 2, 1, 2.1, 0.1]]) {
      const wave = Math.sin(TAU * (u * freq + speed * t) + phase) * 0.5 + 0.5
      const edge = H * (top + 0.12 * Math.sin(TAU * (u * 2 - t) + phase)), height = H * (0.2 + 0.25 * wave)
      for (let j = Math.max(0, Math.floor(edge)); j < Math.min(H * 0.82, edge + height); j++) {
        const f = (j - edge) / height
        c.add(i, j, amp * wave * Math.exp(-f * 3) * (f < 0.05 ? f / 0.05 : 1) * 0.55)
      }
    }
  }
  for (let i = 0; i < W; i++) {
    const ridge = H * (0.82 + 0.05 * Math.sin(i * 0.03) + 0.03 * Math.sin(i * 0.11))
    for (let j = Math.floor(ridge); j < H; j++) c.set(i, j, j < ridge + 1.5 ? 0.25 : 0)
  }
}
