// Original ASCII scenes, drawn as 8-bit grayscale frames for asca_convert.
// Every motion has a period that divides the loop, so the loop is seamless.
//   node scenes.mjs <ocean|space|aurora>  > raw frames on stdout

export const COLS = 100, ROWS = 42
export const W = COLS * 4, H = ROWS * 8 // 4x8 analysis pixels per cell
export const FPS = 12, FRAMES = 144     // 12 s loop

const TAU = Math.PI * 2

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// A float canvas with additive soft dots.
function canvas() {
  const px = new Float32Array(W * H)
  const dot = (x, y, r, v) => {
    const x0 = Math.max(0, Math.floor(x - r * 2)), x1 = Math.min(W - 1, Math.ceil(x + r * 2))
    const y0 = Math.max(0, Math.floor(y - r * 2)), y1 = Math.min(H - 1, Math.ceil(y + r * 2))
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const d2 = ((i - x) ** 2 + (j - y) ** 2) / (r * r)
      if (d2 < 4) px[j * W + i] += v * Math.exp(-d2)
    }
  }
  const bytes = () => Uint8Array.from(px, v => Math.min(255, Math.max(0, v * 255)))
  return { px, dot, bytes }
}

// ── ocean: two jellyfish and marine snow ─────────────────────────────────────
function jelly(c, t, { cx, cy, r, dim, seed }) {
  const pulse = Math.sin(TAU * (t * 3 + seed))           // 3 beats per loop
  const rx = r * (1 + 0.1 * pulse), ry = r * 0.72 * (1 - 0.12 * pulse)
  const y = cy + r * 0.25 * Math.sin(TAU * (t + seed))   // slow bob
  for (let j = Math.floor(y - ry - 2); j <= y + r * 0.2; j++) for (let i = Math.floor(cx - rx - 2); i <= cx + rx + 2; i++) {
    if (i < 0 || j < 0 || i >= W || j >= H) continue
    const dx = (i - cx) / rx, dy = (j - y) / ry
    const d = Math.sqrt(dx * dx + dy * dy)
    const skirt = j > y ? 0.16 * (1 + Math.sin(dx * 14 + TAU * t * 3)) * 0.5 : 0
    if (j > y + ry * skirt + 1) continue
    if (d > 1.02) continue
    const rim = Math.exp(-(((1 - d) * 7) ** 2))             // bright edge
    const organs = 0.35 * Math.exp(-(((d - 0.42) * 9) ** 2)) * (0.6 + 0.4 * Math.cos(Math.atan2(dy, dx) * 4))
    c.px[j * W + i] += dim * (0.22 + 0.9 * rim + organs)
  }
  const n = 9
  for (let k = 0; k < n; k++) {                          // tentacles
    const x0 = cx + rx * 0.85 * (k / (n - 1) * 2 - 1)
    const len = r * (1.9 + 0.5 * Math.sin(k * 1.7))
    for (let s = 0; s < len; s += 1.5) {
      const f = s / len
      const sway = r * 0.18 * f * Math.sin(TAU * (t * 3 + seed) - f * 4 + k)
      c.dot(x0 * (1 - 0.15 * f) + cx * 0.15 * f + sway, y + ry * 0.1 + s, 1.8, dim * 0.38 * (1 - f))
    }
  }
  for (let k = 0; k < 3; k++) {                          // oral arms
    for (let s = 0; s < r * 1.3; s += 1.2) {
      const f = s / (r * 1.3)
      const x = cx + (k - 1) * r * 0.16 + r * 0.12 * Math.sin(TAU * (t * 3 + seed) - f * 6 + k * 2)
      c.dot(x, y + ry * 0.15 + s, 2.6, dim * 0.3 * (1 - f * 0.7))
    }
  }
}

function ocean(t) {
  const c = canvas(), rand = rng(7)
  for (let k = 0; k < 90; k++) {                         // marine snow, falls one screen per loop
    const x = rand() * W, y0 = rand() * H, speed = 1 + Math.floor(rand() * 2)
    const y = (y0 + speed * H * t) % H
    c.dot(x + 3 * Math.sin(TAU * (t * 2 + rand())), y, 1.6, 0.15 + rand() * 0.35)
  }
  jelly(c, t, { cx: W * 0.3, cy: H * 0.2, r: 40, dim: 0.5, seed: 0.37 })
  jelly(c, t, { cx: W * 0.66, cy: H * 0.3, r: 78, dim: 1, seed: 0 })
  return c.bytes()
}

// ── space: parallax stars and a ringed planet ────────────────────────────────
function space(t) {
  const c = canvas(), rand = rng(11)
  for (const [count, speed, size, bright] of [[160, 1, 0.6, 0.3], [60, 2, 0.8, 0.6], [18, 3, 1.1, 1]]) {
    for (let k = 0; k < count; k++) {
      const x = ((rand() * W - speed * W * t) % W + W) % W
      const twinkle = 0.7 + 0.3 * Math.sin(TAU * (t * 4 + rand()))
      c.dot(x, rand() * H, size, bright * twinkle)
    }
  }
  const cx = W * 0.66, cy = H * 0.52, R = H * 0.26, tilt = 0.32
  const ring = (front) => {
    for (let a = 0; a < TAU; a += 0.004) {
      const inFront = Math.sin(a) > 0
      if (inFront !== front) continue
      for (const [rr, v] of [[1.55, 0.7], [1.7, 1], [1.85, 0.5], [2.0, 0.3]]) {
        const x = cx + Math.cos(a) * R * rr, y = cy + Math.sin(a) * R * rr * tilt
        const behind = !front && (x - cx) ** 2 + (y - cy) ** 2 < R * R
        if (!behind) c.dot(x, y, 1, v * 0.5)
      }
    }
  }
  ring(false)
  for (let j = Math.floor(cy - R); j <= cy + R; j++) for (let i = Math.floor(cx - R); i <= cx + R; i++) {
    const dx = (i - cx) / R, dy = (j - cy) / R, d2 = dx * dx + dy * dy
    if (d2 > 1) continue
    const z = Math.sqrt(1 - d2)
    const light = Math.max(0, -0.55 * dx - 0.35 * dy + 0.75 * z)
    const lon = Math.atan2(dx, z) + TAU * t                // one turn per loop
    const bands = 0.55 + 0.25 * Math.sin(dy * 11 + 0.8 * Math.sin(lon * 2)) + 0.15 * Math.sin(lon * 3 + dy * 4)
    c.px[j * W + i] = 0.08 + light * bands
  }
  ring(true)
  return c.bytes()
}

// ── aurora: drifting curtains over a still horizon ───────────────────────────
function aurora(t) {
  const c = canvas(), rand = rng(5)
  for (let k = 0; k < 70; k++) c.dot(rand() * W, rand() * H * 0.6, 0.6, 0.15 + rand() * 0.3)
  for (let i = 0; i < W; i++) {
    const u = i / W
    for (const [amp, freq, speed, phase, top] of [[1, 3, 1, 0, 0.18], [0.7, 5, -2, 1.3, 0.3], [0.5, 2, 1, 2.1, 0.1]]) {
      const wave = Math.sin(TAU * (u * freq + speed * t) + phase) * 0.5 + 0.5
      const edge = H * (top + 0.12 * Math.sin(TAU * (u * 2 - t) + phase))
      const height = H * (0.2 + 0.25 * wave)
      for (let j = Math.max(0, Math.floor(edge)); j < Math.min(H * 0.82, edge + height); j++) {
        const f = (j - edge) / height
        c.px[j * W + i] += amp * wave * Math.exp(-f * 3) * (f < 0.05 ? f / 0.05 : 1) * 0.55
      }
    }
  }
  for (let i = 0; i < W; i++) {                           // mountains
    const ridge = H * (0.82 + 0.05 * Math.sin(i * 0.03) + 0.03 * Math.sin(i * 0.11))
    for (let j = Math.floor(ridge); j < H; j++) c.px[j * W + i] = j < ridge + 1.5 ? 0.25 : 0
  }
  return c.bytes()
}

const scenes = { ocean, space, aurora }
const name = process.argv[2]
if (!scenes[name]) throw new Error(`usage: node scenes.mjs <${Object.keys(scenes).join("|")}>`)
for (let f = 0; f < FRAMES; f++) process.stdout.write(scenes[name](f / FRAMES))
