// Two jellyfish of vertices pulsing in the dark, tentacles of points, marine snow falling.
import { H, TAU, W, globe, rng } from "../lib.mjs"

export const frames = 144

// The bell is the top of a globe that breathes; tentacles hang from its rim as chains of points.
function jelly(c, t, { cx, cy, r, dim, seed }) {
  const pulse = Math.sin(TAU * (t * 3 + seed))           // 3 beats per loop
  const y = cy + r * 0.25 * Math.sin(TAU * (t + seed))   // slow bob
  const rim = globe(c, t, { cx, cy: y, r: r * (1 + 0.1 * pulse), squash: 0.75 - 0.1 * pulse, lat: 8, lon: 14, rows: 4, tilt: 0.3, v: dim })
  rim.forEach(([x0, y0, d], k) => {
    const len = r * (1.7 + 0.5 * Math.sin(k * 1.7))
    for (let s = 5; s < len; s += 5) {
      const f = s / len, sway = r * 0.18 * f * Math.sin(TAU * (t * 3 + seed) - f * 4 + k)
      c.dot(x0 * (1 - 0.15 * f) + cx * 0.15 * f + sway, y0 + s, 1.1, dim * (0.8 - 0.5 * d) * (1 - f))
    }
  })
}

export function draw(t, c) {
  const rand = rng(7)
  for (let k = 0; k < 90; k++) {                         // marine snow, one screen per loop
    const x = rand() * W, y0 = rand() * H, speed = 1 + Math.floor(rand() * 2)
    c.dot(x + 3 * Math.sin(TAU * (t * 2 + rand())), (y0 + speed * H * t) % H, 1.6, 0.15 + rand() * 0.35)
  }
  jelly(c, t, { cx: W * 0.3, cy: H * 0.2, r: 40, dim: 0.5, seed: 0.37 })
  jelly(c, t, { cx: W * 0.66, cy: H * 0.3, r: 78, dim: 1, seed: 0 })
}
