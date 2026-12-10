// Vector UI drawn on the canvas, *in the same 3D space* as the object where it
// makes sense (orbit ring, axis, yaw marker) and in screen space where it
// doesn't (frame brackets, leader line, labels). Mixing both is what makes
// the HUD feel physically attached to the object.
//
// All text comes from the caller each frame (f.corners, f.leader), so the
// overlay knows nothing about what it is framing.
import { projectPoints } from "./project.js";
import { multiply, rotationY } from "../math/mat4.js";
import { damp, clamp } from "../math/scalar.js";

const SEGMENTS = 144;
const TICKS = 72;
const LEVELS = 12; // brightness steps the ring is batched into
/**
 * @typedef {object} OverlayOptions
 * @property {number} [ringY] ring height in the object's local space (-0.74)
 * @property {number} [ringR] ring radius (0.88)
 * @property {number} [axisTop] where the dashed vertical axis ends (0.6)
 * @property {number} [framePad] px between the object's screen bounds and the brackets (30)
 * @property {number} [ringAlpha] brightness multiplier for the hairline ring (1.3)
 * @property {string} [font] canvas font for labels
 */

/**
 * @typedef {object} OverlayFrame
 * @property {import("../math/mat4.js").Mat4} vp world → clip (no model rotation)
 * @property {import("./project.js").Viewport} view
 * @property {number} dt seconds
 * @property {number} time seconds
 * @property {number} yaw the object's rotation, radians
 * @property {number} reveal boot progress 0..1
 * @property {{ minX: number, minY: number, maxX: number, maxY: number, valid: boolean }} bounds object's screen bounds
 * @property {number} focus 0..1
 * @property {{ x: number, y: number, valid: boolean } | null} [focusPoint] leader anchor
 * @property {(string | null)[]} [corners] [topLeft, topRight, bottomLeft, bottomRight]
 * @property {{ label: string, lines?: string[] } | false | null} [leader]
 * @property {number} width
 * @property {number} height
 * @property {number} [lineWidth] ring line width (Frame.hair)
 */

const DEFAULTS = {
  ringY: -0.74,   // ring height in the object's local space
  ringR: 0.88,    // ring radius
  axisTop: 0.6,   // where the dashed vertical axis ends
  framePad: 30,   // px between the object's screen bounds and the brackets
  ringAlpha: 1.3, // brightness multiplier for the (hairline) ring
  font: `500 10px "JetBrains Mono","IBM Plex Mono",ui-monospace,Menlo,Consolas,monospace`,
};

export class Overlay {
  /**
   * @param {{ fg: string, accent: string }} palette
   * @param {OverlayOptions} [options]
   */
  constructor(palette, options = {}) {
    const o = (this.o = { ...DEFAULTS, ...options });
    this.p = palette;

    // Ring = SEGMENTS circle points, then TICKS × (inner, outer) pairs.
    this.count = SEGMENTS + TICKS * 2;
    const g = (this.geo = new Float32Array(this.count * 3));
    for (let i = 0; i < SEGMENTS; i++) {
      const a = (i / SEGMENTS) * Math.PI * 2;
      g.set([Math.cos(a) * o.ringR, o.ringY, Math.sin(a) * o.ringR], i * 3);
    }
    for (let t = 0; t < TICKS; t++) {
      const a = (t / TICKS) * Math.PI * 2;
      const len = t % 6 === 0 ? 0.11 : 0.045;
      const base = (SEGMENTS + t * 2) * 3;
      g.set([Math.cos(a) * (o.ringR + 0.025), o.ringY, Math.sin(a) * (o.ringR + 0.025)], base);
      g.set([Math.cos(a) * (o.ringR + len), o.ringY, Math.sin(a) * (o.ringR + len)], base + 3);
    }
    this.screen = new Float32Array(this.count * 2);
    this.depth = new Float32Array(this.count);

    // Scratch buffers for a few one-off points (axis ends, yaw marker).
    this.pts = new Float32Array(9);
    this.ptsScreen = new Float32Array(6);
    this.ptsDepth = new Float32Array(3);

    this.tmp = new Float32Array(16);
    /** @type {number[][]} ring pieces by brightness, refilled each frame */
    this.levels = Array.from({ length: LEVELS }, () => []);
    /** @type {{ l: number, t: number, r: number, b: number } | null} smoothed bounds */
    this.frame = null;
    /** @type {{ x: number, y: number } | null} smoothed focus point */
    this.leader = null;
  }

  /** @param {CanvasRenderingContext2D} ctx @param {OverlayFrame} f */
  draw(ctx, f) {
    ctx.font = this.o.font;
    if ("letterSpacing" in ctx) ctx.letterSpacing = "1.5px";
    ctx.lineWidth = f.lineWidth ?? 1;
    this.#ring(ctx, f);
    ctx.lineWidth = 1;
    this.#axisAndYaw(ctx, f);
    this.#frame(ctx, f);
    this.#leader(ctx, f);
  }

  /** @param {CanvasRenderingContext2D} ctx @param {OverlayFrame} f */
  #ring(ctx, f) {
    const fade = clamp(f.reveal * 1.6, 0, 1) * this.o.ringAlpha;
    if (fade <= 0) return;
    const mvp = multiply(f.vp, rotationY(-f.time * 0.05), this.tmp);
    projectPoints(mvp, this.geo, this.count, this.screen, this.depth, f.view);
    const s = this.screen, d = this.depth;

    // Canvas 2D is slow per stroke(), fast per lineTo(): sort every piece into a
    // brightness step, then stroke each step as one path (≤ 12 strokes, not ~200).
    const levels = this.levels;
    for (const l of levels) l.length = 0;
    /** @param {number} alpha @param {number} a @param {number} b */
    const add = (alpha, a, b) => {
      const l = Math.min(LEVELS - 1, Math.round(alpha * (LEVELS - 1)));
      if (l > 0) levels[l].push(a, b);
    };
    for (let i = 0; i < SEGMENTS; i++) {
      if (i % 3 === 2) continue; // dashed
      const j = (i + 1) % SEGMENTS;
      add(fade * (0.05 + 0.4 * (1 - (d[i] + d[j]) / 2)), i, j);
    }
    for (let t = 0; t < TICKS; t++) {
      const a = SEGMENTS + t * 2;
      add(fade * (0.05 + 0.55 * (1 - d[a])), a, a + 1);
    }

    ctx.strokeStyle = `rgb(${this.p.fg})`;
    for (let l = 1; l < LEVELS; l++) {
      const list = levels[l];
      if (!list.length) continue;
      ctx.globalAlpha = l / (LEVELS - 1);
      ctx.beginPath();
      for (let k = 0; k < list.length; k += 2) {
        ctx.moveTo(s[list[k] * 2], s[list[k] * 2 + 1]);
        ctx.lineTo(s[list[k + 1] * 2], s[list[k + 1] * 2 + 1]);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /** @param {CanvasRenderingContext2D} ctx @param {OverlayFrame} f */
  #axisAndYaw(ctx, f) {
    const fade = clamp(f.reveal * 1.6 - 0.3, 0, 1);
    if (fade <= 0) return;
    const { ringY, ringR, axisTop } = this.o;
    const fx = Math.sin(f.yaw), fz = Math.cos(f.yaw); // object's forward vector
    this.pts.set([0, ringY, 0, 0, axisTop, 0, fx * ringR * 0.93, ringY, fz * ringR * 0.93]);
    projectPoints(f.vp, this.pts, 3, this.ptsScreen, this.ptsDepth, f.view);
    const [x0, y0, x1, y1, mx, my] = this.ptsScreen;

    // vertical axis
    ctx.strokeStyle = `rgba(${this.p.fg},${0.22 * fade})`;
    ctx.setLineDash([2, 5]);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(x0 - 5, y0); ctx.lineTo(x0 + 5, y0);
    ctx.moveTo(x0, y0 - 5); ctx.lineTo(x0, y0 + 5);
    ctx.stroke();

    // yaw marker on the ring, pointing where the object faces
    const deg = (((f.yaw * 180) / Math.PI) % 360 + 360) % 360;
    ctx.fillStyle = `rgba(${this.p.accent},${fade})`;
    ctx.beginPath();
    ctx.moveTo(mx, my - 4);
    ctx.lineTo(mx + 4, my + 3);
    ctx.lineTo(mx - 4, my + 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = `rgba(${this.p.fg},${0.55 * fade})`;
    ctx.fillText(`${deg.toFixed(1).padStart(5, "0")}°`, mx + 9, my + 4);
  }

  /** @param {CanvasRenderingContext2D} ctx @param {OverlayFrame} f */
  #frame(ctx, f) {
    const b = f.bounds;
    if (!b.valid) return;
    const pad = this.o.framePad;
    const target = { l: b.minX - pad, t: b.minY - pad, r: b.maxX + pad, b: b.maxY + pad };
    if (!this.frame) this.frame = { ...target };
    const fr = this.frame;
    fr.l = damp(fr.l, target.l, 5, f.dt);
    fr.t = damp(fr.t, target.t, 5, f.dt);
    fr.r = damp(fr.r, target.r, 5, f.dt);
    fr.b = damp(fr.b, target.b, 5, f.dt);
    const { l, t, r, b: bt } = fr;
    const arm = 14;

    ctx.strokeStyle = `rgba(${this.p.fg},0.55)`;
    ctx.beginPath();
    ctx.moveTo(l, t + arm); ctx.lineTo(l, t); ctx.lineTo(l + arm, t);
    ctx.moveTo(r - arm, t); ctx.lineTo(r, t); ctx.lineTo(r, t + arm);
    ctx.moveTo(r, bt - arm); ctx.lineTo(r, bt); ctx.lineTo(r - arm, bt);
    ctx.moveTo(l + arm, bt); ctx.lineTo(l, bt); ctx.lineTo(l, bt - arm);
    ctx.stroke();

    // boot scan line sweeping upward
    if (f.reveal < 1) {
      const y = bt + (t - bt) * f.reveal;
      ctx.strokeStyle = `rgba(${this.p.accent},${0.7 * (1 - f.reveal)})`;
      ctx.beginPath();
      ctx.moveTo(l, y);
      ctx.lineTo(r, y);
      ctx.stroke();
    }

    const c = f.corners;
    if (!c) return;
    ctx.fillStyle = `rgba(${this.p.fg},0.45)`;
    ctx.textAlign = "left";
    if (c[0]) ctx.fillText(c[0], l, t - 10);
    if (c[2]) ctx.fillText(c[2], l, bt + 18);
    ctx.textAlign = "right";
    if (c[1]) ctx.fillText(c[1], r, t - 10);
    if (c[3]) ctx.fillText(c[3], r, bt + 18);
    ctx.textAlign = "left";
  }

  /** @param {CanvasRenderingContext2D} ctx @param {OverlayFrame} f */
  #leader(ctx, f) {
    const fp = f.focusPoint;
    if (f.focus < 0.02 || !fp?.valid || !this.frame) {
      if (f.focus < 0.02) this.leader = null;
      return;
    }
    if (!this.leader) this.leader = { x: fp.x, y: fp.y };
    this.leader.x = damp(this.leader.x, fp.x, 8, f.dt);
    this.leader.y = damp(this.leader.y, fp.y, 8, f.dt);
    const { x, y } = this.leader;

    // label sits outside the frame on whichever side has room
    const right = this.frame.r + 150 < f.width;
    const lx = right ? this.frame.r + 24 : this.frame.l - 24;
    const ly = clamp(y - 70, 90, f.height - 120);
    const dir = right ? 1 : -1;
    const a = f.focus;

    ctx.strokeStyle = `rgba(${this.p.accent},${0.9 * a})`;
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.moveTo(x - 11, y); ctx.lineTo(x - 8, y);
    ctx.moveTo(x + 8, y); ctx.lineTo(x + 11, y);
    ctx.moveTo(x, y - 11); ctx.lineTo(x, y - 8);
    ctx.moveTo(x, y + 8); ctx.lineTo(x, y + 11);
    ctx.stroke();

    // elbow: diagonal out of the target, then horizontal to the label
    const ex = lx - dir * 36;
    ctx.strokeStyle = `rgba(${this.p.accent},${0.6 * a})`;
    ctx.beginPath();
    ctx.moveTo(x + dir * 6 * 0.7, y - 6 * 0.7);
    ctx.lineTo(ex, ly);
    ctx.lineTo(lx, ly);
    ctx.stroke();

    const text = f.leader;
    if (!text) return;
    ctx.textAlign = right ? "left" : "right";
    const tx = lx + dir * 8;
    ctx.fillStyle = `rgba(${this.p.accent},${a})`;
    ctx.fillText(text.label, tx, ly + 4);
    ctx.fillStyle = `rgba(${this.p.fg},${0.55 * a})`;
    text.lines?.forEach((line, i) => ctx.fillText(line, tx, ly + 22 + i * 16));
    ctx.textAlign = "left";
  }
}
