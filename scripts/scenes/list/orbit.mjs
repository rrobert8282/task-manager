// A small star system: planets on their orbits, an asteroid belt, a comet swinging by. 24 s loop.
import { H, TAU, W, comet, rng, stars } from "../lib.mjs"

export const frames = 288

export function draw(t, c) {
  stars(c, t, { count: 120, seed: 41, bright: 0.35 })
  const cx = W * 0.6, cy = H * 0.5, tilt = 0.38
  for (let k = 0; k < 10; k++) c.dot(cx, cy, 10 + k * 3, 0.08 * (1 - k / 10) * (1 + 0.1 * Math.sin(TAU * t * 6)))
  c.dot(cx, cy, 7, 1.2)                                              // the star

  const rand = rng(3)
  for (let k = 0; k < 140; k++) {                                    // asteroid belt, one turn per loop
    const a = rand() * TAU + TAU * t, rr = 118 + rand() * 14
    c.dot(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * tilt, 1, 0.55)
  }
  for (const [rr, turns, size, v] of [[42, 4, 3.5, 1.2], [72, 3, 5, 1.3], [100, 2, 4.4, 1.2], [160, 1, 7.5, 1.4]]) {
    for (let a = 0; a < TAU; a += 0.05) c.dot(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * tilt, 1, 0.22) // orbit trace
    const a = TAU * turns * t + rr
    const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * tilt
    c.dot(x, y, size, v * (Math.sin(a) < 0 ? 0.6 : 1))                // dimmer behind the star
  }
  comet(c, t, { from: [W * 0.05, -20], to: [W * 0.9, H + 20], start: 0.1, end: 0.32, tail: 80 })
}
