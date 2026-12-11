// Live vector scenes drawn with gtfo-engine, the way gtfo-ui draws its brain:
// point graphs with depth cueing, pulses running their edges, and the HUD overlay.
// Each scene is made once per palette and then called every frame with the time step.
import {
  GraphRenderer, Overlay, Pulses, bit, createGraph, damp, easeInOutCubic, lookAt, mulberry32, multiply,
  nearestEdges, perspective, rotationY, sampleEllipsoids, scaling, sweepOrder, translation,
  type Ellipsoid, type Frame, type Graph,
} from "gtfo-engine"
import en from "./i18n/en"

type Palette = { fg: string; accent: string }
type Words = typeof en.scene // the overlay's labels, in the user's language
export type Live = (f: Frame, dt: number) => void

const BRIGHT = { edgeAlpha: 0.9, nodeAlpha: 1 }, RING = { ringAlpha: 2.3 } // the engine defaults, +80%
const lens = perspective((32 * Math.PI) / 180, 1, 0.1, 40)
const BOOT = 2.6

// Where each scene sits: camera, size (share of the shorter screen side), height of its centre.
type Framing = { eye: [number, number, number]; size: number; top?: number }
const FRAMING: Record<string, Framing> = {
  brain: { eye: [0, 0.42, 3.3], size: 0.3 },
  cluster: { eye: [0, 1.4, 6.5], size: 0.3 },
  grid: { eye: [0, 0.5, 3.3], size: 0.2, top: 0.28 },
}

// World → clip for a camera looking at the origin, placed right of centre on wide screens.
function camera({ w, h }: Frame, { eye, size, top = 0.46 }: Framing) {
  const vp = multiply(lens, lookAt(eye, [0, 0, 0], [0, 1, 0]))
  const d = Math.hypot(...eye), wide = w >= 900
  const view = { cx: w * (wide ? 0.6 : 0.5), cy: h * top, scale: Math.min(w, h) * size, depthNear: d - 1.2, depthFar: d + 1.2 }
  return { vp, view }
}

// The part of a w×h screen a scene ever draws on (CSS px), so its canvas, and what the browser
// redraws each frame, is only that big. Measured over whole label cycles: a scene stays within
// 1.3 sizes of its centre, and the leader's label sticks out a fixed width on either side.
// Edges are on a 4 px grid so the canvas lands on whole device pixels (sharp hairlines).
export function area(scene: string, w: number, h: number) {
  if (w < 900) return { x: 0, y: 0, w, h }
  const { size, top = 0.46 } = FRAMING[scene], s = Math.min(w, h) * size, cx = w * 0.6, cy = h * top
  const x = Math.max(0, Math.floor((cx - 1.3 * s - 240) / 4) * 4), y = Math.max(0, Math.floor((cy - 0.9 * s - 60) / 4) * 4)
  return { x, y, w: Math.min(w, Math.ceil((cx + 1.3 * s + 240) / 4) * 4) - x, h: Math.min(h, Math.ceil((cy + 1.3 * s + 40) / 4) * 4) - y }
}

const model = (vp: Float32Array, ...ms: Float32Array[]) => ms.reduce((m, next) => multiply(m, next), vp)

function graphOf(shapes: Ellipsoid[], seed: number, density: number, radius: number) {
  const rng = mulberry32(seed)
  const { positions, groups, side } = sampleEllipsoids(shapes, rng, { density })
  const pos = new Float32Array(positions), count = groups.length
  const edges = nearestEdges(pos, count, { radius, perNode: 3, side })
  return createGraph({ positions: pos, groups, edges, reveal: sweepOrder(pos, count, rng), groupCount: 8 })
}

// ── Brain: gtfo-ui's cortex map. Regions light up one at a time with a labelled leader.
const cortex = (_x: number, y: number, z: number) => (z > 0.28 ? 1 : z < -0.36 ? 3 : y < -0.08 ? 4 : 2)
const BRAIN: Ellipsoid[] = [
  { group: cortex, c: [-0.32, 0.05, 0], r: [0.36, 0.45, 0.78], side: -1, folds: 1, squash: 0.7, medial: 0.9 },
  { group: cortex, c: [0.32, 0.05, 0], r: [0.36, 0.45, 0.78], side: 1, folds: 1, squash: 0.7, medial: 0.9 },
  { group: 4, c: [-0.44, -0.26, 0.1], r: [0.21, 0.19, 0.42], side: -1, folds: 0.8 },
  { group: 4, c: [0.44, -0.26, 0.1], r: [0.21, 0.19, 0.42], side: 1, folds: 0.8 },
  { group: 5, c: [-0.17, -0.42, -0.56], r: [0.22, 0.16, 0.23], folds: 0.6 },
  { group: 5, c: [0.17, -0.42, -0.56], r: [0.22, 0.16, 0.23], folds: 0.6 },
  { group: 6, c: [0, -0.56, -0.28], r: [0.085, 0.3, 0.095] },
  { group: 7, c: [-0.11, -0.04, -0.06], r: [0.1, 0.08, 0.13], side: -1, interior: true, count: 26 },
  { group: 7, c: [0.11, -0.04, -0.06], r: [0.1, 0.08, 0.13], side: 1, interior: true, count: 26 },
]

function brain(p: Palette, words: Words): Live {
  const graph = graphOf(BRAIN, 7, 150, 0.14)
  return scan(graph, p, words, { ...FRAMING.brain, labels: words.regions, cycle: 6 })
}

// ── Grid's core: two nested icosahedra wired by spokes, over the baked ASCII floor.
function icosahedra(): Graph {
  const g = (1 + Math.sqrt(5)) / 2
  const v = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]]
  const unit = Math.hypot(1, g), positions: number[] = [], edges: number[] = []
  for (const s of [0.7, 0.3]) for (const p of v) positions.push(...p.map(c => (c / unit) * s))
  for (let i = 0; i < 12; i++) {
    edges.push(i, i + 12)                                                      // spokes
    for (let j = i + 1; j < 12; j++)
      if (Math.abs(Math.hypot(v[i][0] - v[j][0], v[i][1] - v[j][1], v[i][2] - v[j][2]) - 2) < 0.01) edges.push(i, j, i + 12, j + 12)
  }
  return createGraph({ positions, groups: Array.from({ length: 24 }, (_, i) => (i < 12 ? 1 : 2)), edges, groupCount: 8 })
}

function grid(p: Palette, words: Words): Live {
  return scan(icosahedra(), p, words, { ...FRAMING.grid, labels: words.core, cycle: 5 })
}

// A turning graph with pulses, ring, frame and a leader that visits `labels` (groups 1..n) in turn.
function scan(graph: Graph, p: Palette, words: Words, o: Framing & { labels: string[]; cycle: number }): Live {
  const renderer = new GraphRenderer(graph, p, BRIGHT), pulses = new Pulses(graph, mulberry32(99)), overlay = new Overlay(p, RING)
  const labels = o.labels.map(l => l.toUpperCase()), stats = [words.nodes, words.links].map(w => w.toUpperCase())
  let time = 0, yaw = -1.25, focus = 0
  return (f, dt) => {
    time += dt
    yaw += dt * 0.13 * (1 - 0.7 * focus)
    const reveal = easeInOutCubic(Math.min(1, time / BOOT))
    const turn = Math.floor(time / o.cycle), group = 1 + (turn % (o.labels.length - 1))
    focus = damp(focus, time > BOOT && time % o.cycle < o.cycle * 0.7 ? 1 : 0, 4, dt)
    pulses.update(dt, bit(group), reveal >= 1)

    const { vp, view } = camera(f, o)
    const mvp = model(vp, rotationY(yaw))
    renderer.render(f.ctx, mvp, view, { reveal, mask: bit(group), focus, activity: pulses.activity, lineWidth: f.hair })
    pulses.draw(f.ctx, renderer.screen, renderer.depth, p)
    overlay.draw(f.ctx, {
      vp, view, dt, time, yaw, reveal, focus, bounds: renderer.bounds, focusPoint: renderer.focus,
      leader: focus > 0.02 && { label: labels[group], lines: [`${stats[0]} ${renderer.focus.nodes}  ${stats[1]} ${renderer.focus.links}`] },
      lineWidth: f.hair, width: f.w, height: f.h,
    })
  }
}

// ── Cluster: point-shell planets turning at their own pace, moons on the orbit ring.
const SPHERE: Ellipsoid[] = [{ group: 1, c: [0, 0, 0], r: [1, 1, 1], folds: 0.3 }]
const BODIES = [  // x, y, z, radius, spin (rad/s)
  [0, 0, 0, 1, 0.15], [-2.3, 1, -1.5, 0.45, 0.4], [2.6, 1.3, -2.5, 0.32, -0.5], [-1.6, -1.2, 1, 0.28, 0.6], [2.2, -1.1, 0.4, 0.5, 0.25],
]
const MOONS = [[1.8, 0.35, 0.16], [1.8, -0.22, 0.1]] // orbit radius, speed (rad/s), radius

function cluster(p: Palette): Live {
  const planet = graphOf(SPHERE, 3, 40, 0.42), moon = graphOf(SPHERE, 5, 10, 0.9)
  const planets = BODIES.map(() => new GraphRenderer(planet, p, BRIGHT)), moons = MOONS.map(() => new GraphRenderer(moon, p, BRIGHT))
  const pulses = new Pulses(planet, mulberry32(9), { max: 24 })
  const overlay = new Overlay(p, { ...RING, ringY: 0, ringR: 1.8 })
  let time = 0
  return (f, dt) => {
    time += dt
    const reveal = easeInOutCubic(Math.min(1, time / BOOT))
    pulses.update(dt, 0, reveal >= 1)
    const { vp, view } = camera(f, FRAMING.cluster)
    view.depthNear -= 2
    view.depthFar += 2
    const draw = (r: GraphRenderer, m: Float32Array, activity: Float32Array | null = null) =>
      r.render(f.ctx, m, view, { reveal, mask: 0, focus: 0, activity, lineWidth: f.hair })

    BODIES.forEach(([x, y, z, size, spin], i) =>
      draw(planets[i], model(vp, translation(x, y, z), scaling(size), rotationY(time * spin)), i ? null : pulses.activity))
    pulses.draw(f.ctx, planets[0].screen, planets[0].depth, p)
    MOONS.forEach(([orbit, speed, size], i) => {
      const a = time * speed + i * Math.PI
      draw(moons[i], model(vp, translation(Math.cos(a) * orbit, 0, Math.sin(a) * orbit), scaling(size), rotationY(time)))
    })
    overlay.draw(f.ctx, { vp, view, dt, time, yaw: time * 0.15, reveal, focus: 0, bounds: planets[0].bounds, lineWidth: f.hair, width: f.w, height: f.h })
  }
}

export const LIVE: Record<string, (p: Palette, words: Words) => Live> = { brain, cluster, grid }
