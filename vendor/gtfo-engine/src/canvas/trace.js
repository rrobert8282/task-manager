import { brackets, dashedH, ruler } from "./primitives.js";
import { font, rgba } from "./palette.js";

// Scrolling line traces for live signals. Newest sample on the right edge.
// When there are more samples than pixel columns, each column keeps its min
// and max, so a short spike is never lost.

/**
 * @typedef {object} Rect
 * @property {number} x @property {number} y @property {number} w @property {number} h
 */

/**
 * @typedef {object} Series
 * @property {import("../data/ring.js").Ring} ring
 * @property {string} rgb "r, g, b"
 * @property {number} [alpha]
 */

/**
 * @typedef {object} Threshold
 * @property {number} value
 * @property {string} rgb
 * @property {string} [label]
 */

/**
 * @typedef {object} TraceOptions
 * @property {number} window how many of the newest samples span the full width
 * @property {number} min
 * @property {number} max
 * @property {readonly Threshold[]} [thresholds]
 * @property {number} [divisions] horizontal grid divisions (default 4)
 * @property {string} [label]
 */

/**
 * Min/max per column over the newest `window` samples of `ring`.
 * Returns how many columns hold data (fewer than `columns` while the ring is
 * filling). Columns are right-aligned: column columns-1 holds the newest sample.
 * @param {import("../data/ring.js").Ring} ring
 * @param {number} window @param {number} columns
 * @param {Float32Array} outMin @param {Float32Array} outMax
 * @returns {number}
 */
export function decimate(ring, window, columns, outMin, outMax) {
  const n = Math.min(ring.length, window);
  if (n === 0 || columns <= 0) return 0;
  const first = ring.length - n; // index (oldest-first) of the first sample in view
  const perCol = window / columns; // samples per column for a full window
  const offset = window - n; // empty samples at the left while filling
  let used = 0;
  for (let c = 0; c < columns; c++) {
    const a = Math.floor(c * perCol) - offset;
    const b = Math.max(a + 1, Math.floor((c + 1) * perCol) - offset); // ≥ 1 sample per column
    if (b <= 0) continue; // column is left of the data
    let lo = Infinity, hi = -Infinity;
    for (let s = Math.max(0, a); s < b && s < n; s++) {
      const v = ring.at(first + s);
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
    outMin[c] = lo;
    outMax[c] = hi;
    used++;
  }
  return used;
}

/** Keeps its scratch buffers, so drawing allocates nothing per frame. */
export class TraceRenderer {
  constructor() {
    /** @private */
    this.lo = new Float32Array(0);
    /** @private */
    this.hi = new Float32Array(0);
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {Rect} r
   * @param {readonly Series[]} series
   * @param {TraceOptions} o
   * @param {import("./palette.js").Palette} p
   */
  draw(ctx, r, series, o, p) {
    const { min, max, divisions = 4 } = o;
    /** @param {number} v */
    const yOf = (v) => r.y + r.h - ((v - min) / (max - min)) * r.h;
    ctx.lineWidth = 1;

    // frame: faint grid, ruler on the left, corner brackets
    ctx.strokeStyle = rgba(p.fg, 0.07);
    ctx.beginPath();
    for (let i = 1; i < divisions; i++) {
      const y = Math.round(r.y + (r.h * i) / divisions) + 0.5;
      ctx.moveTo(r.x, y);
      ctx.lineTo(r.x + r.w, y);
    }
    ctx.stroke();
    ctx.strokeStyle = rgba(p.fg, 0.22);
    ruler(ctx, r.x, r.y, r.h, { vertical: true, step: r.h / (divisions * 5), major: 5, short: 3, long: 6 });
    ctx.strokeStyle = rgba(p.fg, 0.35);
    brackets(ctx, r.x, r.y, r.w, r.h, 8);

    if (o.label) {
      ctx.font = font(9);
      ctx.fillStyle = rgba(p.fg, 0.45);
      ctx.textBaseline = "top";
      ctx.textAlign = "left";
      ctx.fillText(o.label, r.x + 12, r.y + 6);
    }

    // thresholds
    for (const t of o.thresholds ?? []) {
      if (t.value < min || t.value > max) continue;
      const y = yOf(t.value);
      ctx.strokeStyle = rgba(t.rgb, 0.7);
      dashedH(ctx, r.x + 8, r.x + r.w, y, 3, 5);
      if (t.label) {
        ctx.font = font(9);
        ctx.fillStyle = rgba(t.rgb, 0.9);
        ctx.textAlign = "right";
        ctx.textBaseline = "bottom";
        ctx.fillText(t.label, r.x + r.w - 4, y - 2);
      }
    }

    // series
    const cols = Math.max(1, Math.floor(r.w));
    if (this.lo.length < cols) {
      this.lo = new Float32Array(cols);
      this.hi = new Float32Array(cols);
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(r.x, r.y, r.w, r.h);
    ctx.clip();
    ctx.lineJoin = "bevel";
    for (const s of series) {
      const used = decimate(s.ring, o.window, cols, this.lo, this.hi);
      if (!used) continue;
      ctx.strokeStyle = rgba(s.rgb, s.alpha ?? 1);
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      const startCol = cols - used;
      for (let c = startCol; c < cols; c++) {
        const x = r.x + c + 0.5;
        const a = yOf(this.lo[c]), b = yOf(this.hi[c]);
        if (c === startCol) ctx.moveTo(x, a);
        else ctx.lineTo(x, a);
        if (b !== a) ctx.lineTo(x, b);
      }
      ctx.stroke();
      // newest-value marker on the right edge
      const yl = yOf(s.ring.latest());
      ctx.fillStyle = rgba(s.rgb, 1);
      ctx.fillRect(r.x + r.w - 4, yl - 1.5, 4, 3);
    }
    ctx.restore();
  }
}
