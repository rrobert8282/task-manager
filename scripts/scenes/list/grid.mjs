// Industrial: a floor grid streaming toward you. The core above it is live vector (client/vector.ts).
import { H, W } from "../lib.mjs"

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
}
