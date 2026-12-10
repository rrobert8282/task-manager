// A vector wireframe ship cruising through streaming stars, banking gently, engines
// flickering. gtfo flair: tracking brackets, a heading line and a scrolling ruler. 12 s loop.
import { H, TAU, W, brackets, camera, rng, wrap } from "../lib.mjs"

export const frames = 144

// Hull: cross-section rings along z (nose at +z), joined lengthwise; wings and fins as outlines.
const ring = (z, rx, ry, n = 8) => Array.from({ length: n }, (_, k) => {
  const a = (k / n) * TAU + TAU / 16
  return [Math.cos(a) * rx, Math.sin(a) * ry, z]
})
const rings = [ring(1.25, 0.16, 0.1), ring(0.6, 0.34, 0.2), ring(-0.3, 0.42, 0.24), ring(-1.05, 0.34, 0.2), ring(-1.3, 0.26, 0.16)]
const nose = [0, 0, 2.1]
const wing = s => [[s * 0.38, -0.04, 0.35], [s * 1.55, -0.12, -0.75], [s * 1.6, -0.12, -1.0], [s * 0.4, -0.06, -0.95]]
const fin = [[0, 0.22, -0.45], [0, 0.62, -1.05], [0, 0.6, -1.25], [0, 0.2, -1.2]]
const engines = [-0.18, 0.18].map(x => ring(-1.36, 0.1, 0.1, 10).map(([a, b, z]) => [a + x, b - 0.02, z]))

const segments = []
for (const r of [...rings, ...engines]) r.forEach((v, k) => segments.push([v, r[(k + 1) % r.length]]))
for (let i = 0; i < rings.length - 1; i++) rings[i].forEach((v, k) => segments.push([v, rings[i + 1][k]]))
rings[0].forEach(v => segments.push([nose, v]))
for (const outline of [wing(1), wing(-1), fin]) outline.forEach((v, k) => segments.push([v, outline[(k + 1) % outline.length]]))

const rand = rng(31)
const starfield = Array.from({ length: 140 }, () => ({ x: rand() * W, y: rand() * H, depth: 1 + Math.floor(rand() * 3) }))
const sparks = Array.from({ length: 26 }, () => ({ ph: rand(), dy: (rand() - 0.5) * 10, side: rand() < 0.5 ? -1 : 1 }))

export function draw(t, c) {
  for (const s of starfield) {                                    // stars stream left; near ones as streaks
    const x = wrap(s.x - W * s.depth * t * 2, W), len = s.depth * s.depth * 3
    c.line(x, s.y, x + len, s.y, 0.8, 0.12 * s.depth, 0.02)
  }

  const bank = 0.18 * Math.sin(TAU * t), bob = 6 * Math.sin(TAU * t * 2)
  const cx = W * 0.58, cy = H * 0.5 + bob
  const view = camera({ cx, cy, scale: 80, yaw: 1.15 + 0.1 * Math.sin(TAU * t), pitch: 0.55 + bank, dist: 8 })
  let x0 = W, x1 = 0, y0 = H, y1 = 0
  for (const [a, b] of segments) {
    const p = view(...a), q = view(...b), fade = 1 - (p[2] + q[2]) / 2
    c.line(p[0], p[1], q[0], q[1], 1.2, 0.35 + 0.65 * fade)
    x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1])
  }

  for (const e of engines) {                                      // engine glow and exhaust
    const [gx, gy] = view(e[0][0] - 0.1, e[0][1], -1.4)
    c.dot(gx, gy, 5 + 1.5 * Math.sin(TAU * t * 12), 0.5)
    for (const s of sparks) {
      const f = wrap(t * 4 + s.ph, 1)
      c.dot(gx - f * 90, gy + s.dy * f + s.side * 2, 1.4 * (1 - f) + 0.3, 0.7 * (1 - f))
    }
  }

  brackets(c, x0 - 16, y0 - 14, x1 + 16, y1 + 14, 16, 0.5)        // tracking box and heading line
  const [nx, ny] = view(...nose)
  for (let k = 0; k < 10; k++) c.dot(nx + 14 + k * 9, ny - k * 1.2, 0.8, 0.4 * (1 - k / 10))

  const y = H - 22                                                // ruler scrolling with the flight
  c.hline(W * 0.3, W * 0.92, y, 1, 0.25)
  for (let k = 0; k < 30; k++) {
    const x = W * 0.3 + wrap(k * 24 - t * 24 * 5, 30 * 24) * 0.8
    if (x < W * 0.92) c.line(x, y, x, y - (k % 5 === 0 ? 9 : 4), 1, 0.35)
  }
}
