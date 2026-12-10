// The gtfo-ui brain: a hollow point cloud on ellipsoids, wired by nearest neighbours and
// long pathways, turning once per loop. Signal pulses run its edges; a tick ring, frame
// brackets and a leader line that hops between regions give the HUD flair. 16 s loop.
import { mulberry32, nearestEdges, sampleEllipsoids } from "gtfo-engine"
import { H, TAU, W, brackets, camera, rng, wrap } from "../lib.mjs"

export const frames = 192

// Same blobs as gtfo-ui/src/brain.js: hemispheres, temporal lobes, cerebellum, stem, core.
const COMPONENTS = [
  { c: [-0.32, 0.05, 0], r: [0.36, 0.45, 0.78], side: -1, folds: 1, squash: 0.7, medial: 0.9 },
  { c: [0.32, 0.05, 0], r: [0.36, 0.45, 0.78], side: 1, folds: 1, squash: 0.7, medial: 0.9 },
  { c: [-0.44, -0.26, 0.1], r: [0.21, 0.19, 0.42], side: -1, folds: 0.8 },
  { c: [0.44, -0.26, 0.1], r: [0.21, 0.19, 0.42], side: 1, folds: 0.8 },
  { c: [-0.17, -0.42, -0.56], r: [0.22, 0.16, 0.23], folds: 0.6 },
  { c: [0.17, -0.42, -0.56], r: [0.22, 0.16, 0.23], folds: 0.6 },
  { c: [0, -0.56, -0.28], r: [0.085, 0.3, 0.095] },
  { c: [-0.11, -0.04, -0.06], r: [0.1, 0.08, 0.13], side: -1, interior: true, count: 20 },
  { c: [0.11, -0.04, -0.06], r: [0.1, 0.08, 0.13], side: 1, interior: true, count: 20 },
]

const { positions, side } = sampleEllipsoids(COMPONENTS, mulberry32(7), { density: 70 })
const count = side.length
const pos = new Float32Array(positions)
const edges = nearestEdges(pos, count, { radius: 0.2, perNode: 3, side })
const point = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]

// Neighbour lists, for pulses that wander along edges.
const near = Array.from({ length: count }, () => [])
for (let e = 0; e < edges.length; e += 2) { near[edges[e]].push(edges[e + 1]); near[edges[e + 1]].push(edges[e]) }

const rand = rng(17)
const pulses = Array.from({ length: 22 }, () => {
  const path = [Math.floor(rand() * count)]
  for (let k = 0; k < 9; k++) {
    const options = near[path[path.length - 1]].filter(n => !path.includes(n))
    if (!options.length) break
    path.push(options[Math.floor(rand() * options.length)])
  }
  return { path, laps: 1 + Math.floor(rand() * 3), phase: rand() }
})

// The leader line points at one region per quarter loop.
const targets = [[-0.5, 0.25, 0.45], [0.45, 0.35, -0.2], [0.2, -0.45, -0.55], [-0.5, -0.3, 0.2]]

export function draw(t, c) {
  const cx = W * 0.62, cy = H * 0.47
  const view = camera({ cx, cy, scale: 112, yaw: TAU * t, pitch: 0.32, dist: 4.5 })
  const p = Array.from({ length: count }, (_, i) => view(...point(i)))

  for (let e = 0; e < edges.length; e += 2) {                   // hairline wiring, back faded
    const a = p[edges[e]], b = p[edges[e + 1]], fade = 1 - (a[2] + b[2]) / 2
    c.line(a[0], a[1], b[0], b[1], 0.9, 0.08 + 0.32 * fade)
  }
  for (const [x, y, d] of p) c.dot(x, y, 1.1, 0.15 + 0.35 * (1 - d))

  for (const { path, laps, phase } of pulses) {                // pulses with short trails
    const f = wrap(t * laps + phase, 1), at = f * (path.length - 1), fade = Math.sin(Math.PI * f)
    for (let k = 0; k < 4; k++) {
      const s = Math.max(0, at - k * 0.25), i = Math.floor(s), u = s - i
      const a = p[path[i]], b = p[path[Math.min(i + 1, path.length - 1)]]
      c.dot(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 1.6 - k * 0.25, fade * (1 - k * 0.22))
    }
  }

  for (let k = 0; k < 72; k++) {                                // tick ring under the brain, turning with it
    const a = (k / 72) * TAU, long = k % 6 === 0
    const [x0, y0, d] = view(Math.cos(a) * 1.05, -0.72, Math.sin(a) * 1.05)
    const [x1, y1] = view(Math.cos(a) * (long ? 1.17 : 1.11), -0.72, Math.sin(a) * (long ? 1.17 : 1.11))
    c.line(x0, y0, x1, y1, 0.9, (long ? 0.5 : 0.25) * (1.1 - d))
  }

  brackets(c, cx - 150, cy - 130, cx + 150, cy + 130, 22, 0.45)

  const q = Math.floor(t * 4), local = t * 4 - q, show = Math.min(1, local * 6, (1 - local) * 6)
  const [tx, ty] = view(...targets[q])                           // leader: dot, elbow, label bar
  const ex = tx + (tx < cx ? -40 : 40), lx = tx < cx ? cx - 175 : cx + 175
  c.dot(tx, ty, 2.2, show)
  c.line(tx, ty, ex, ty - 30, 1, 0.6 * show)
  c.line(ex, ty - 30, lx, ty - 30, 1, 0.6 * show)
  c.line(lx, ty - 36, lx + (tx < cx ? -30 : 30) * show, ty - 36, 1.4, 0.8 * show)
}
