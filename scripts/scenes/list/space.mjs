// A ringed planet turning over drifting parallax stars.
import { H, TAU, W, planet, rng, wrap } from "../lib.mjs"

export const frames = 144

export function draw(t, c) {
  const rand = rng(11)
  for (const [count, speed, size, bright] of [[160, 1, 0.6, 0.3], [60, 2, 0.8, 0.6], [18, 3, 1.1, 1]])
    for (let k = 0; k < count; k++)
      c.dot(wrap(rand() * W - speed * W * t, W), rand() * H, size, bright * (0.7 + 0.3 * Math.sin(TAU * (t * 4 + rand()))))

  const cx = W * 0.66, cy = H * 0.52, R = H * 0.26, tilt = 0.32
  const ring = front => {
    for (let a = 0; a < TAU; a += 0.004) {
      if ((Math.sin(a) > 0) !== front) continue
      for (const [rr, v] of [[1.55, 0.7], [1.7, 1], [1.85, 0.5], [2.0, 0.3]]) {
        const x = cx + Math.cos(a) * R * rr, y = cy + Math.sin(a) * R * rr * tilt
        if (front || (x - cx) ** 2 + (y - cy) ** 2 > R * R) c.dot(x, y, 1, v * 0.5)
      }
    }
  }
  ring(false)
  planet(c, t, { cx, cy, r: R, bands: 11, base: 0.08 })
  ring(true)
}
