// Industrial: a floor grid streaming toward you, a wireframe core turning above it.
import { H, TAU, W } from "../lib.mjs"

export const frames = 144

const project = (x, y, z, cx, cy, f) => [cx + (x * f) / z, cy + (y * f) / z]

export function draw(t, c) {
  const cx = W * 0.6, horizon = H * 0.55, f = 160
  c.hline(0, W, horizon, 1.4, 0.5)                                      // horizon glow
  for (let k = 0; k < 4; k++) for (let i = 0; i < W; i += 2) c.dot(i, horizon - 2 - k * 3, 2, 0.02 * (4 - k))

  // camera 1 unit above the floor: a floor point (x, z) lands at horizon + f / z
  for (let x = -14; x <= 14; x++) {                                     // rails toward the horizon
    const [x1, y1] = project(x * 0.6, 1, 1, cx, horizon, f), [x2, y2] = project(x * 0.6, 1, 40, cx, horizon, f)
    c.line(x1, y1, x2, y2, 1.1, 0.6, 0.04)
  }
  for (let k = 0; k < 24; k++) {                                        // cross lines move one spacing per loop, the farthest fading in
    const step = k + 1 - (t * 4) % 1, z = 1 + step * 0.8
    const [x1, y] = project(-9, 1, z, cx, horizon, f), [x2] = project(9, 1, z, cx, horizon, f)
    if (y < H) c.hline(Math.max(0, x1), Math.min(W, x2), y, 1.2, Math.min(0.8, 1.6 / z, 24 - step))
  }

  // a turning icosahedron, one turn per loop
  const p = (1 + Math.sqrt(5)) / 2
  const v = [[-1, p, 0], [1, p, 0], [-1, -p, 0], [1, -p, 0], [0, -1, p], [0, 1, p], [0, -1, -p], [0, 1, -p], [p, 0, -1], [p, 0, 1], [-p, 0, -1], [-p, 0, 1]]
  const a = TAU * t, b = 0.4
  const pts = v.map(([x, y, z]) => {
    const x1 = x * Math.cos(a) + z * Math.sin(a), z1 = -x * Math.sin(a) + z * Math.cos(a)
    const y1 = y * Math.cos(b) - z1 * Math.sin(b), z2 = y * Math.sin(b) + z1 * Math.cos(b)
    return [cx + x1 * 30, H * 0.3 + y1 * 30 + 4 * Math.sin(TAU * t * 2), z2]
  })
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) {
    const d = Math.hypot(v[i][0] - v[j][0], v[i][1] - v[j][1], v[i][2] - v[j][2])
    if (Math.abs(d - 2) < 0.01) c.line(pts[i][0], pts[i][1], pts[j][0], pts[j][1], 1.1, 0.75 + 0.15 * (pts[i][2] + pts[j][2]) / 2)
  }
  for (const [x, y] of pts) c.dot(x, y, 1.2, 0.8)
}
