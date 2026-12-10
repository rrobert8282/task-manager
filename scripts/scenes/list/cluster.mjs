// A cluster of turning vertex globes, moons on their orbits; a comet passes once per loop. 24 s loop.
import { H, TAU, W, comet, globe, stars } from "../lib.mjs"

export const frames = 288

const PLANETS = [
  { cx: 0.62, cy: 0.5, r: 0.2, turns: 1, moons: [[1.8, 2, 0.12], [2.5, -1, 0.08]] },
  { cx: 0.36, cy: 0.3, r: 0.09, turns: 2, moons: [[1.9, 3, 0.25]] },
  { cx: 0.84, cy: 0.22, r: 0.06, turns: -2, moons: [] },
  { cx: 0.42, cy: 0.74, r: 0.05, turns: 3, moons: [] },
  { cx: 0.86, cy: 0.78, r: 0.11, turns: 1, moons: [[1.7, 2, 0.15]] },
]

export function draw(t, c) {
  stars(c, t, { count: 160, seed: 31, bright: 0.45 })
  PLANETS.forEach((p, i) => {
    const cx = W * p.cx, cy = H * p.cy, r = H * p.r
    globe(c, t, { cx, cy, r, turns: p.turns, tilt: 0.3 + i * 0.1 })
    for (const [dist, speed, size] of p.moons) {
      const a = TAU * speed * t + i, x = cx + Math.cos(a) * r * dist, y = cy + Math.sin(a) * r * dist * 0.35
      for (let s = 1; s < 12; s++) {                                     // dotted orbit trail behind the moon
        const b = a - Math.sign(speed) * s * 0.12
        c.dot(cx + Math.cos(b) * r * dist, cy + Math.sin(b) * r * dist * 0.35, 0.8, 0.3 * (1 - s / 12))
      }
      c.dot(x, y, Math.max(1.2, r * size * 0.6), 0.65 + 0.25 * Math.sin(a))  // dimmer behind
    }
  })
  comet(c, t, { from: [-40, H * 0.1], to: [W + 40, H * 0.6], start: 0.35, end: 0.6, tail: 90 })
}
