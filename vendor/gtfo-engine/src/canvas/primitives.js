// Small vector pieces of the GTFO look. All take CSS-pixel coordinates and
// stroke with whatever strokeStyle / lineWidth the caller set. Lines are put on
// half pixels so 1 px strokes stay crisp.

/** @param {number} v */
const px = (v) => Math.round(v) + 0.5;

/**
 * Corner brackets around a box: ⌜ ⌝ ⌞ ⌟
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x @param {number} y @param {number} w @param {number} h
 * @param {number} [len] arm length
 */
export function brackets(ctx, x, y, w, h, len = 10) {
  const l = px(x), t = px(y), r = px(x + w) - 1, b = px(y + h) - 1;
  ctx.beginPath();
  ctx.moveTo(l, t + len); ctx.lineTo(l, t); ctx.lineTo(l + len, t);
  ctx.moveTo(r - len, t); ctx.lineTo(r, t); ctx.lineTo(r, t + len);
  ctx.moveTo(r, b - len); ctx.lineTo(r, b); ctx.lineTo(r - len, b);
  ctx.moveTo(l + len, b); ctx.lineTo(l, b); ctx.lineTo(l, b - len);
  ctx.stroke();
}

/**
 * @typedef {object} RulerOptions
 * @property {number} [step] px between ticks (default 8)
 * @property {number} [major] every n-th tick is long (default 5)
 * @property {number} [short] short tick length (default 3)
 * @property {number} [long] long tick length (default 7)
 * @property {boolean} [vertical]
 * @property {1 | -1} [dir] side the ticks grow toward: 1 = down/right, -1 = up/left
 */

/**
 * Tick ruler along an axis.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x @param {number} y @param {number} length
 * @param {RulerOptions} [options]
 */
export function ruler(ctx, x, y, length, { step = 8, major = 5, short = 3, long = 7, vertical = false, dir = 1 } = {}) {
  ctx.beginPath();
  for (let i = 0, p = 0; p <= length; i++, p += step) {
    const len = (i % major === 0 ? long : short) * dir;
    if (vertical) {
      const yy = px(y + p);
      ctx.moveTo(x, yy); ctx.lineTo(x + len, yy);
    } else {
      const xx = px(x + p);
      ctx.moveTo(xx, y); ctx.lineTo(xx, y + len);
    }
  }
  ctx.stroke();
}

/**
 * Segmented ring with ticks, filled clockwise from 12 o'clock up to `progress`
 * (gauges, countdowns). The empty part is drawn with `dimStyle`.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} cx @param {number} cy @param {number} r @param {number} progress 0..1
 * @param {{ ticks?: number, len?: number, onStyle: string, dimStyle: string }} options
 */
export function tickRing(ctx, cx, cy, r, progress, { ticks = 60, len = 8, onStyle, dimStyle }) {
  const lit = Math.round(Math.max(0, Math.min(1, progress)) * ticks);
  /** @type {[string, number, number][]} */
  const parts = [[onStyle, 0, lit], [dimStyle, lit, ticks]];
  for (const [style, from, to] of parts) {
    if (from >= to) continue;
    ctx.strokeStyle = style;
    ctx.beginPath();
    for (let i = from; i < to; i++) {
      const a = (i / ticks) * Math.PI * 2 - Math.PI / 2;
      const c = Math.cos(a), s = Math.sin(a);
      const l = i % 5 === 0 ? len * 1.6 : len;
      ctx.moveTo(cx + c * r, cy + s * r);
      ctx.lineTo(cx + c * (r - l), cy + s * (r - l));
    }
    ctx.stroke();
  }
}

/**
 * Leader line: from an anchor, diagonally to an elbow, then flat to the label.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} ax anchor @param {number} ay
 * @param {number} ex elbow @param {number} ey
 * @param {number} lx where the flat part ends
 */
export function leader(ctx, ax, ay, ex, ey, lx) {
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(ex, ey);
  ctx.lineTo(lx, ey);
  ctx.stroke();
  ctx.fillRect(ax - 1.5, ay - 1.5, 3, 3);
}

/**
 * Dashed horizontal line, e.g. a threshold.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x0 @param {number} x1 @param {number} y
 * @param {number} [dash] @param {number} [gap]
 */
export function dashedH(ctx, x0, x1, y, dash = 4, gap = 4) {
  ctx.beginPath();
  const yy = px(y);
  for (let x = x0; x < x1; x += dash + gap) {
    ctx.moveTo(x, yy);
    ctx.lineTo(Math.min(x + dash, x1), yy);
  }
  ctx.stroke();
}
