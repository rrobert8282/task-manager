import type { Asca } from "./asca"

// Plays a decoded .asca animation on a canvas, redrawing only the cells that change.
// Every glyph is drawn once per row colour and brightness, over the background, and kept as pixels:
// a frame then just copies each changed cell's pixels in (putImageData), with no text drawing or
// blending. The canvas is opaque, CPU-backed (one upload per frame) and only as big as the part
// of the grid on screen. Measured on the ocean scene, this is within ~8% of what a canvas costs
// that changes one pixel per frame: the rest is the browser's own price for a frame.
export type Tint = { bg: string; top: number[]; bottom: number[]; alpha: (level: number) => number }

const FONT = `"JetBrains Mono", ui-monospace, monospace`

export function asciiLayer(canvas: HTMLCanvasElement, anim: Asca) {
  const ctx = canvas.getContext("2d", { alpha: false, willReadFrequently: true })!
  const { cols, rows, ramp, grid } = anim
  const top = ramp.length - 1
  let cell = 0, x0 = 0, y0 = 0 // device px; (x0, y0) is cell 0 relative to the canvas
  let tint: Tint | null = null
  let glyphs: ImageData[] = [] // [row * (top + 1) + level]; level 0 is a blank cell

  // Fit the grid's height to the box (cells are 1:2). Narrow boxes show at least 60% of
  // the width, cropped around the subject (right of centre).
  function fit(box: HTMLElement) {
    const dpr = Math.min(devicePixelRatio, 1.5)
    const w = Math.round(box.clientWidth * dpr), h = Math.round(box.clientHeight * dpr)
    cell = Math.max(1, Math.floor(Math.min(h / rows / 2, w / cols / 0.6)))
    const left = Math.round(w / 2 - cell * cols * (cell * cols > w ? 0.62 : 0.5)), up = Math.round((h - cell * 2 * rows) / 2)
    const x = Math.max(0, left), y = Math.max(0, up)
    canvas.width = Math.min(w, left + cell * cols) - x
    canvas.height = Math.min(h, up + cell * 2 * rows) - y
    Object.assign(canvas.style, { left: `${x / dpr}px`, top: `${y / dpr}px`, width: `${canvas.width / dpr}px`, height: `${canvas.height / dpr}px` })
    x0 = left - x
    y0 = up - y
    paint()
  }

  // Draws every glyph in every row's colour, then the whole grid.
  function paint(next = tint) {
    tint = next
    if (!tint || !cell) return
    const h = cell * 2
    const sheet = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!
    sheet.canvas.width = cell * (top + 1)
    sheet.canvas.height = h * rows
    sheet.fillStyle = tint.bg
    sheet.fillRect(0, 0, sheet.canvas.width, sheet.canvas.height)
    sheet.font = `${cell * 1.7}px ${FONT}`
    sheet.textBaseline = "top"
    glyphs = []
    for (let r = 0; r < rows; r++) {
      const t = rows > 1 ? r / (rows - 1) : 0
      sheet.fillStyle = `rgb(${tint.top.map((v, i) => Math.round(v + (tint!.bottom[i] - v) * t))})`
      for (let g = 0; g <= top; g++) {
        sheet.globalAlpha = tint.alpha(g / top)
        if (g) sheet.fillText(ramp[g], g * cell, r * h)
        glyphs.push(sheet.getImageData(g * cell, r * h, cell, h))
      }
    }
    ctx.fillStyle = tint.bg
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    for (let i = 0; i < grid.length; i++) if (grid[i]) draw(i)
  }

  function draw(i: number) {
    const x = x0 + (i % cols) * cell
    if (x + cell <= 0 || x >= canvas.width) return // cropped off a narrow screen
    const r = (i / cols) | 0
    ctx.putImageData(glyphs[r * (top + 1) + (grid[i] <= top ? grid[i] : 0)], x, y0 + r * cell * 2)
  }

  // Advances one frame, redrawing only the cells that changed.
  function step() {
    const changed = anim.next()
    if (glyphs.length) for (const i of changed) draw(i)
  }

  return { fit, paint, step, fps: anim.fps }
}
