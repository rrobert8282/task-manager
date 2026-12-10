// A cluster of planets and moons; a comet passes once per loop. 24 s loop.
import { H, TAU, W, comet, planet, stars } from "../lib.mjs"

export const frames = 288

const PLANETS = [
  { cx: 0.62, cy: 0.5, r: 0.2, turns: 1, bands: 10, moons: [[1.8, 2, 0.12], [2.5, -1, 0.08]] },
  { cx: 0.36, cy: 0.3, r: 0.09, turns: 2, bands: 6, moons: [[1.9, 3, 0.25]] },
  { cx: 0.84, cy: 0.22, r: 0.06, turns: -2, bands: 14, moons: [] },
  { cx: 0.42, cy: 0.74, r: 0.05, turns: 3, bands: 5, moons: [] },
  { cx: 0.86, cy: 0.78, r: 0.11, turns: 1, bands: 8, moons: [[1.7, 2, 0.15]] },
]

export function draw(t, c) {
  stars(c, t, { count: 160, seed: 31, bright: 0.45 })
  PLANETS.forEach((p, i) => {
    const cx = W * p.cx, cy = H * p.cy, r = H * p.r
    for (const [dist, speed, size] of p.moons) {                     // moons behind, then in front
      const a = TAU * speed * t + i
      if (Math.sin(a) < 0) c.dot(cx + Math.cos(a) * r * dist, cy + Math.sin(a) * r * dist * 0.35, r * size, 0.5)
    }
    planet(c, t, { cx, cy, r, turns: p.turns, bands: p.bands, seed: i * 1.7 })
    for (const [dist, speed, size] of p.moons) {
      const a = TAU * speed * t + i
      if (Math.sin(a) >= 0) c.dot(cx + Math.cos(a) * r * dist, cy + Math.sin(a) * r * dist * 0.35, r * size, 0.8)
    }
  })
  comet(c, t, { from: [-40, H * 0.1], to: [W + 40, H * 0.6], start: 0.35, end: 0.6, tail: 90 })
}
