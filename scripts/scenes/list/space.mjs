// A ringed globe of vertices turning over drifting parallax stars; its rings are bands of
// points streaming around it, framed by gtfo brackets.
import { H, TAU, W, brackets, camera, globe, rng, wrap } from "../lib.mjs"

export const frames = 144

export function draw(t, c) {
  const rand = rng(11)
  for (const [count, speed, size, bright] of [[160, 1, 0.6, 0.3], [60, 2, 0.8, 0.6], [18, 3, 1.1, 1]])
    for (let k = 0; k < count; k++)
      c.dot(wrap(rand() * W - speed * W * t, W), rand() * H, size, bright * (0.7 + 0.3 * Math.sin(TAU * (t * 4 + rand()))))

  const cx = W * 0.6, cy = H * 0.5, R = H * 0.22
  globe(c, t, { cx, cy, r: R, lat: 8, tilt: 0.35 })

  const view = camera({ cx, cy, scale: R / 1.2, yaw: TAU * t / 2, pitch: 0.35, dist: 6 })
  for (const [radius, count, v] of [[1.55, 120, 0.6], [1.75, 160, 0.9], [1.95, 180, 0.45]]) {
    for (let k = 0; k < count; k++) {                                   // ring points, hidden behind the globe
      const a = TAU * (k + 0.5) / count, [x, y, d] = view(Math.cos(a) * radius, 0, Math.sin(a) * radius)
      if (d < 0.5 || (x - cx) ** 2 + (y - cy) ** 2 > R * R) c.dot(x, y, 0.9, v * (1 - 0.6 * d))
    }
  }
  brackets(c, cx - R * 2.1, cy - R * 1.4, cx + R * 2.1, cy + R * 1.4, 22, 0.4)
}
