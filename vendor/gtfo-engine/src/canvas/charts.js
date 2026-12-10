import { dashedH, ruler } from "./primitives.js";
import { font, rgba } from "./palette.js";

// Static charts in the GTFO look: one series each, one y-axis, thin marks.
// Text is drawn in text ink (fg), never in the series colour.

/** @typedef {import("./trace.js").Rect} Rect */
/** @typedef {import("./palette.js").Palette} Palette */

/**
 * Round up to 1, 2 or 5 × 10^n: a readable axis top.
 * @param {number} v
 * @returns {number}
 */
export function niceMax(v) {
  if (!(v > 0)) return 1;
  const e = 10 ** Math.floor(Math.log10(v));
  for (const m of [1, 2, 5, 10]) if (v <= m * e) return m * e;
  return 10 * e;
}

/**
 * @typedef {object} BarOptions
 * @property {(i: number) => string} xLabel label under bar i ('' to skip)
 * @property {(v: number) => string} format text of the selected bar (top-right)
 * @property {number | null} [selected]
 * @property {string} [caption] corner caption, top-left
 */

/**
 * Plot area inside the canvas rect (leaves room for labels): used for hit testing too.
 * @param {Rect} r
 * @returns {Rect}
 */
export function barPlot(r) {
  return { x: r.x + 10, y: r.y + 26, w: r.w - 14, h: r.h - 46 };
}

/**
 * Bar index under x (CSS px), or null.
 * @param {Rect} r @param {number} n @param {number} x
 * @returns {number | null}
 */
export function barAt(r, n, x) {
  const p = barPlot(r);
  const i = Math.floor(((x - p.x) / p.w) * n);
  return i >= 0 && i < n ? i : null;
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Rect} r
 * @param {readonly number[]} values
 * @param {BarOptions} o
 * @param {Palette} pal
 */
export function drawBars(ctx, r, values, o, pal) {
  const p = barPlot(r);
  const n = values.length;
  const top = niceMax(Math.max(...values, 0));
  /** @param {number} v */
  const yOf = (v) => p.y + p.h - (v / top) * p.h;

  // recessive frame: two grid lines, baseline, left ruler
  ctx.lineWidth = 1;
  ctx.strokeStyle = rgba(pal.fg, 0.07);
  for (const f of [0.5, 1]) dashedH(ctx, p.x, p.x + p.w, Math.round(yOf(top * f)) + 0.5, 2, 4);
  ctx.strokeStyle = rgba(pal.fg, 0.3);
  ctx.beginPath();
  ctx.moveTo(p.x, Math.round(p.y + p.h) + 0.5);
  ctx.lineTo(p.x + p.w, Math.round(p.y + p.h) + 0.5);
  ctx.stroke();
  ctx.strokeStyle = rgba(pal.fg, 0.2);
  ruler(ctx, p.x - 6, p.y, p.h, { vertical: true, step: p.h / 10, major: 5, short: 2, long: 5 });

  ctx.font = font(9);
  ctx.fillStyle = rgba(pal.fg, 0.45);
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  if (o.caption) ctx.fillText(o.caption, r.x + 4, r.y + 2);
  // axis top, on its grid line
  ctx.textBaseline = "bottom";
  ctx.fillText(String(top), p.x + 2, Math.round(yOf(top)) - 2);
  // the selected bar's value: in the header, so it never collides with bars
  if (o.selected != null && o.selected < n) {
    ctx.fillStyle = rgba(pal.fg, 0.95);
    ctx.font = font(11, 600);
    ctx.textAlign = "right";
    ctx.textBaseline = "top";
    ctx.fillText(o.format(values[o.selected]), r.x + r.w - 4, r.y + 1);
    ctx.font = font(9);
  }

  // bars: 2 px gap, ≤ 18 px wide, 2 px rounded top, anchored to the baseline
  const slot = p.w / n;
  const bw = Math.max(1, Math.min(18, slot - 2));
  for (let i = 0; i < n; i++) {
    const v = values[i];
    const x = p.x + i * slot + (slot - bw) / 2;
    const sel = o.selected === i;
    if (v > 0) {
      const y = yOf(v), h = p.y + p.h - y;
      ctx.fillStyle = rgba(pal.accent, o.selected == null || sel ? 0.9 : 0.4);
      ctx.beginPath();
      ctx.roundRect(x, y, bw, Math.max(1, h), [Math.min(2, bw / 2), Math.min(2, bw / 2), 0, 0]);
      ctx.fill();
    }
    const lab = o.xLabel(i);
    if (lab) {
      ctx.fillStyle = rgba(pal.fg, sel ? 0.9 : 0.45);
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(lab, x + bw / 2, p.y + p.h + 6);
    }
  }
}

/**
 * @typedef {object} LinePoint
 * @property {number} x 0..1 across the range
 * @property {number} y
 */

/**
 * @typedef {object} LineOptions
 * @property {number} yMax
 * @property {{ value: number, label: string }} [ref] dashed reference level
 * @property {string} [caption]
 * @property {readonly { x: number, label: string }[]} [ticks]
 */

/**
 * A 2 px line over 0..yMax with an optional dashed reference level.
 * Gaps longer than 4% of the range break the line.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Rect} r
 * @param {readonly LinePoint[]} pts
 * @param {LineOptions} o
 * @param {Palette} pal
 */
export function drawLine(ctx, r, pts, o, pal) {
  const p = barPlot(r);
  /** @param {number} x */
  const xOf = (x) => p.x + x * p.w;
  /** @param {number} v */
  const yOf = (v) => p.y + p.h - (v / o.yMax) * p.h;
  ctx.lineWidth = 1;
  ctx.strokeStyle = rgba(pal.fg, 0.3);
  ctx.beginPath();
  ctx.moveTo(p.x, Math.round(p.y + p.h) + 0.5);
  ctx.lineTo(p.x + p.w, Math.round(p.y + p.h) + 0.5);
  ctx.stroke();
  ctx.font = font(9);
  ctx.fillStyle = rgba(pal.fg, 0.45);
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  if (o.caption) ctx.fillText(o.caption, r.x + 4, r.y + 2);
  for (const t of o.ticks ?? []) {
    ctx.textAlign = "center";
    ctx.fillText(t.label, xOf(t.x), p.y + p.h + 6);
  }
  if (o.ref) {
    ctx.strokeStyle = rgba(pal.alert, 0.6);
    dashedH(ctx, p.x, p.x + p.w, Math.round(yOf(o.ref.value)) + 0.5, 3, 4);
    ctx.fillStyle = rgba(pal.fg, 0.55);
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";
    ctx.fillText(o.ref.label, p.x + p.w, yOf(o.ref.value) - 2);
  }
  if (!pts.length) return;
  ctx.strokeStyle = rgba(pal.accent, 0.9);
  ctx.lineWidth = 2;
  ctx.lineJoin = "round";
  ctx.beginPath();
  pts.forEach((pt, i) =>
    i && pt.x - pts[i - 1].x < 0.04 ? ctx.lineTo(xOf(pt.x), yOf(pt.y)) : ctx.moveTo(xOf(pt.x), yOf(pt.y)),
  );
  ctx.stroke();
  const last = pts[pts.length - 1];
  ctx.fillStyle = rgba(pal.accent, 1);
  ctx.beginPath();
  ctx.arc(xOf(last.x), yOf(last.y), 4, 0, Math.PI * 2);
  ctx.fill();
}
