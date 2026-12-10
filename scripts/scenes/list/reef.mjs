// A school of fish circling a reef, big fish crossing, kelp and bubbles. 24 s loop.
import { H, TAU, W, rng, wrap } from "../lib.mjs"

export const frames = 288

function fish(c, x, y, angle, size, v) {
  const ux = Math.cos(angle), uy = Math.sin(angle)
  for (let k = -3; k <= 3; k++) c.dot(x + ux * k * size, y + uy * k * size * 0.6, size * (1.2 - Math.abs(k) * 0.12), v * 0.9)
  const tx = x - ux * size * 4.2, ty = y - uy * size * 2.5          // tail fin
  c.dot(tx - uy * size * 1.4, ty + ux * size * 0.9, size * 0.8, v * 0.7)
  c.dot(tx + uy * size * 1.4, ty - ux * size * 0.9, size * 0.8, v * 0.7)
}

export function draw(t, c) {
  const rand = rng(21)
  for (let k = 0; k < 4; k++) {                                     // light shafts from above
    const x0 = W * (0.15 + k * 0.25) + 20 * Math.sin(TAU * (t + k * 0.3))
    for (let j = 0; j < H * 0.7; j += 2) c.dot(x0 + j * 0.35, j, 6, 0.012 * (1 - j / (H * 0.7)))
  }
  for (let k = 0; k < 14; k++) {                                    // kelp
    const x0 = rand() * W, len = H * (0.2 + rand() * 0.3), ph = rand()
    for (let s = 0; s < len; s += 2) {
      const f = s / len
      c.dot(x0 + 8 * f * Math.sin(TAU * (t * 2 + ph) - f * 3), H - s, 1.4, 0.35 * (1 - f * 0.5))
    }
  }
  for (let k = 0; k < 30; k++) {                                    // bubbles rise one or two screens per loop
    const x = rand() * W, y0 = rand() * H, speed = 1 + Math.floor(rand() * 2)
    c.dot(x + 2 * Math.sin(TAU * (t * 6 + rand())), wrap(y0 - speed * H * t, H), 1, 0.3)
  }
  // the school follows a figure-eight; each fish keeps a slot in a turning formation
  const pos = s => [W * (0.55 + 0.28 * Math.sin(TAU * s)), H * (0.45 + 0.16 * Math.sin(TAU * 2 * s))]
  for (let k = 0; k < 34; k++) {
    const lag = rand() * 0.04, s = t - lag
    const [x, y] = pos(s), [nx, ny] = pos(s + 0.002)
    const slot = rand() * TAU, ring = 14 + rand() * 46
    const ox = Math.cos(slot + TAU * t * 2) * ring, oy = Math.sin(slot + TAU * t * 2) * ring * 0.5
    fish(c, x + ox, y + oy + 3 * Math.sin(TAU * (t * 8 + k * 0.1)), Math.atan2(ny - y, nx - x), 1.8, 0.8 + rand() * 0.4)
  }
  for (const [y, speed, size] of [[0.25, 1, 2.6], [0.7, -2, 2], [0.85, 1, 3.2]]) { // loners crossing
    const span = W + 120, x = wrap(rand() * span + speed * span * t, span) - 60
    fish(c, x, H * y + 6 * Math.sin(TAU * (t * 3 + y)), speed > 0 ? 0 : Math.PI, size, 0.9)
  }
  for (let i = 0; i < W; i++) {                                     // sand and rocks
    const floor = H * (0.93 + 0.03 * Math.sin(i * 0.05) + 0.02 * Math.sin(i * 0.17))
    for (let j = Math.floor(floor); j < H; j++) c.add(i, j, 0.18)
  }
}
