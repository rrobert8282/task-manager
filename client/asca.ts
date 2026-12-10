// Decoder for .asca animations (format: ASCII-Converter/core/FORMAT.md),
// ported from asciiwall's C player. next() decodes one frame into `grid`
// (one ramp index per cell) and returns the indices of the cells that changed.

export type Asca = {
  cols: number
  rows: number
  fps: number
  frames: number
  ramp: string
  grid: Uint8Array
  next: () => number[]
}

export function openAsca(buffer: ArrayBuffer): Asca {
  const data = new Uint8Array(buffer)
  const view = new DataView(buffer)
  const ascii = (from: number, to: number) => String.fromCharCode(...data.subarray(from, to))
  if (ascii(0, 4) !== "ASCA" || data[4] !== 1 || data[5] & 2) throw new Error("Not a v1 .asca file")

  const loop = data[5] & 1
  const cols = view.getUint16(6, true), rows = view.getUint16(8, true), fps = view.getUint16(10, true)
  const frames = view.getUint32(12, true)
  const ramp = ascii(20, 20 + data[18])
  const cells = cols * rows
  const grid = new Uint8Array(cells)

  let at = 48, frame = 0
  const varint = () => {
    let v = 0
    for (let i = 0; i < 4; i++) {
      const b = data[at++]
      v |= (b & 0x7f) << (7 * i)
      if (!(b & 0x80)) return v
    }
    throw new Error("Bad varint")
  }

  // Writes n cells from packed nibbles at `from` (or one repeated glyph), noting changes.
  const put = (pos: number, n: number, from: number, repeat: number, changed: number[]) => {
    for (let i = 0; i < n; i++) {
      const g = from < 0 ? repeat : (data[from + (i >> 1)] >> ((i & 1) * 4)) & 15
      if (grid[pos + i] !== g) { grid[pos + i] = g; changed.push(pos + i) }
    }
  }

  function next() {
    const changed: number[] = []
    if (frame === frames) {
      if (!loop) return changed
      at = 48
      frame = 0
    }
    const type = data[at++]
    const end = varint() + at
    let pos = 0
    while (at < end) {
      if (type === 0) {
        const h = varint(), n = (h >> 1) + 1
        if (h & 1) put(pos, n, -1, data[at++] & 15, changed)
        else { put(pos, n, at, 0, changed); at += (n + 1) >> 1 }
        pos += n
      } else {
        pos += varint()
        const n = varint()
        put(pos, n, at, 0, changed)
        at += (n + 1) >> 1
        pos += n
      }
    }
    at = end
    frame++
    return changed
  }

  return { cols, rows, fps, frames, ramp, grid, next }
}
