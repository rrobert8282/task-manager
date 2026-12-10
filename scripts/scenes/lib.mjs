// Helpers for drawing scenes as 8-bit grayscale frames for asca_convert.
// A scene exports `frames` and `draw(t, c)` with t in 0..1 over the loop; every
// motion has a period that divides the loop, so playback loops seamlessly.

export const COLS = 100, ROWS = 42
export const W = COLS * 4, H = ROWS * 8 // 4x8 analysis pixels per cell
export const FPS = 12
export const TAU = Math.PI * 2

export function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const wrap = (v, size) => ((v % size) + size) % size

// A float canvas, 0..1 per pixel, with additive soft shapes.
export function canvas() {
  const px = new Float32Array(W * H)
  const add = (i, j, v) => { if (i >= 0 && j >= 0 && i < W && j < H) px[j * W + i] += v }
  const set = (i, j, v) => { if (i >= 0 && j >= 0 && i < W && j < H) px[j * W + i] = v }

  // soft round dot
  const dot = (x, y, r, v) => {
    const x0 = Math.max(0, Math.floor(x - r * 2)), x1 = Math.min(W - 1, Math.ceil(x + r * 2))
    const y0 = Math.max(0, Math.floor(y - r * 2)), y1 = Math.min(H - 1, Math.ceil(y + r * 2))
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const d2 = ((i - x) ** 2 + (j - y) ** 2) / (r * r)
      if (d2 < 4) px[j * W + i] += v * Math.exp(-d2)
    }
  }

  // soft line of even brightness (dots spaced 0.8 r apart sum to about 2.2x one dot)
  const line = (x0, y0, x1, y1, r, v0, v1 = v0) => {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (r * 0.8)))
    for (let k = 0; k <= n; k++) {
      const f = k / n
      dot(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, r, (v0 + (v1 - v0) * f) / 2.2)
    }
  }

  // A row (or column) of one cell is 8 (or 4) pixels: thin features need r >= ~1.2 to survive.
  const hline = (x0, x1, y, r, v) => line(x0, y, x1, y, r, v)

  // filled shape: shade(dx, dy, d) for points with d = distance/r < 1
  const disc = (cx, cy, r, shade, sy = 1) => {
    for (let j = Math.floor(cy - r * sy); j <= cy + r * sy; j++) for (let i = Math.floor(cx - r); i <= cx + r; i++) {
      const dx = (i - cx) / r, dy = (j - cy) / (r * sy), d = Math.hypot(dx, dy)
      if (d < 1) set(i, j, shade(dx, dy, d))
    }
  }

  const bytes = () => Uint8Array.from(px, v => Math.min(255, Math.max(0, v * 255)))
  return { px, add, set, dot, line, hline, disc, bytes }
}

// A banded, lit sphere turning `turns` times per loop (planets).
export function planet(c, t, { cx, cy, r, turns = 1, bands = 9, light = [-0.55, -0.35, 0.75], base = 0.06, seed = 0 }) {
  c.disc(cx, cy, r, (dx, dy, d) => {
    const z = Math.sqrt(1 - d * d)
    const lit = Math.max(0, light[0] * dx + light[1] * dy + light[2] * z)
    const lon = Math.atan2(dx, z) + TAU * turns * t + seed
    const tone = 0.55 + 0.25 * Math.sin(dy * bands + seed + 0.8 * Math.sin(lon * 2)) + 0.15 * Math.sin(lon * 3 + dy * 4)
    return base + lit * tone
  })
}

// Background stars that twinkle `rate` times per loop.
export function stars(c, t, { count, seed, bright = 0.5, size = 0.6, rate = 3, top = 0, bottom = 1 }) {
  const rand = rng(seed)
  for (let k = 0; k < count; k++) {
    const x = rand() * W, y = (top + rand() * (bottom - top)) * H, ph = rand(), b = bright * (0.4 + rand() * 0.6)
    c.dot(x, y, size, b * (0.65 + 0.35 * Math.sin(TAU * (t * rate + ph))))
  }
}

// A comet crossing between `from` and `to` during the part of the loop [start, end].
export function comet(c, t, { from, to, start, end, tail = 60, v = 1 }) {
  if (t < start || t > end) return
  const f = (t - start) / (end - start)
  const x = from[0] + (to[0] - from[0]) * f, y = from[1] + (to[1] - from[1]) * f
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]), ux = (to[0] - from[0]) / len, uy = (to[1] - from[1]) / len
  const fade = Math.sin(Math.PI * f) // appears and fades out
  c.dot(x, y, 2.2, v * fade)
  for (let s = 2; s < tail; s += 1.5) c.dot(x - ux * s, y - uy * s + Math.sin(s * 0.2) * s * 0.03, 1.2 + s * 0.02, v * fade * 0.5 * (1 - s / tail))
}

// 3D → screen: turn about y (yaw), tilt about x (pitch), then perspective.
// Returns [x, y, depth] with depth 0 (near) .. 1 (far), for fading the back.
export function camera({ cx, cy, scale, yaw = 0, pitch = 0, dist = 4 }) {
  const cy_ = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch)
  return (x, y, z) => {
    const x1 = x * cy_ + z * sy, z1 = -x * sy + z * cy_
    const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp
    const k = dist / (dist - z2)
    return [cx + x1 * k * scale, cy - y2 * k * scale, Math.min(1, Math.max(0, (1 - z2) / 2))]
  }
}

// gtfo frame brackets: four corner ticks around a box.
export function brackets(c, x0, y0, x1, y1, len, v) {
  for (const [x, y, dx, dy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x1, y1, -1, -1], [x0, y1, 1, -1]]) {
    c.line(x, y, x + dx * len, y, 1.1, v)
    c.line(x, y, x, y + dy * len * 0.6, 1.1, v)
  }
}
