// The whole screen in glyphs: rings spreading from three slowly circling emitters,
// interfering where they meet. Brightness is banded so crests read as clean contour
// lines of characters instead of noise. 12 s loop.
import { H, TAU, W } from "../lib.mjs"

export const frames = 144

const emitters = [
  { x: 0.62, y: 0.45, r: 0.16, turns: 1, phase: 0, k: 0.085, speed: 3 },
  { x: 0.3, y: 0.7, r: 0.1, turns: -1, phase: 2, k: 0.07, speed: 2 },
  { x: 0.85, y: 0.25, r: 0.08, turns: 1, phase: 4, k: 0.1, speed: 4 },
]

export function draw(t, c) {
  const at = emitters.map(e => [
    W * (e.x + e.r * Math.cos(TAU * e.turns * t + e.phase)),
    H * (e.y + e.r * 0.8 * Math.sin(TAU * e.turns * t + e.phase)),
  ])
  // one sample per 2x4 pixels is plenty: a cell is 4x8
  for (let j = 0; j < H; j += 4) for (let i = 0; i < W; i += 2) {
    let sum = 0
    emitters.forEach((e, n) => {
      const d = Math.hypot(i - at[n][0], (j - at[n][1]) * 1.4)
      sum += Math.cos(d * e.k - TAU * e.speed * t) / (1 + d / 160)
    })
    const band = Math.round(Math.max(0, sum + 0.4) * 2.2) / 6          // a few clean levels
    const v = Math.min(0.85, band * band * 1.4)
    for (let dj = 0; dj < 4; dj++) for (let di = 0; di < 2; di++) c.set(i + di, j + dj, v)
  }
  for (const [x, y] of at) for (let k = 0; k < 3; k++) c.dot(x, y, 3 + k * 4, 0.3 / (k + 1))  // emitter cores
}
