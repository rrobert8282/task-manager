// Draws a graph (see geometry/graph.js) with depth cueing and group highlights.
//
// Performance trick, BATCHING: Canvas 2D is slow per stroke() call and fast per
// lineTo(). So instead of stroking each edge with its own alpha, every edge's
// brightness is rounded to one of `levels` steps, and each step is drawn as
// ONE path with ONE stroke. ~2500 edges → at most ~30 stroke calls per frame.
//
// Edges are drawn `lineWidth` wide; pass stage.hair (one device pixel) for the
// fast hairline path. The default alphas are tuned for hairlines.
import { projectPoints } from "./project.js";
import { smoothstep } from "../math/scalar.js";
import { bit } from "../geometry/graph.js";

/**
 * @typedef {object} GraphRendererOptions
 * @property {number} [levels] brightness steps edges/nodes are batched into (16)
 * @property {number} [edgeAlpha] brightest plain edge (0.5, tuned for hairlines)
 * @property {number} [nodeAlpha] (0.9)
 * @property {number} [hiEdgeAlpha] highlighted groups (1)
 * @property {number} [hiNodeAlpha] (1)
 * @property {number} [activityLevels] steps for activity flashes (8)
 */

/**
 * @typedef {object} GraphRenderState
 * @property {number} reveal boot progress 0..1
 * @property {number} mask group bitmask to highlight (0 = none)
 * @property {number} focus 0..1, how strongly the highlight applies
 * @property {Float32Array | null} [activity] per-node 0..1 flashes (Pulses.activity)
 * @property {number} [lineWidth] edge width; pass Frame.hair for hairlines
 */

const DEFAULTS = {
  levels: 16,
  edgeAlpha: 0.5,   // brightest plain edge
  nodeAlpha: 0.9,
  hiEdgeAlpha: 1,   // highlighted groups
  hiNodeAlpha: 1,
  activityLevels: 8,
};

export class GraphRenderer {
  /**
   * @param {import("../geometry/graph.js").Graph} graph
   * @param {{ fg: string, accent: string }} palette "r, g, b" strings (see readPalette)
   * @param {GraphRendererOptions} [options]
   */
  constructor(graph, palette, options = {}) {
    const o = (this.o = { ...DEFAULTS, ...options });
    this.graph = graph;
    this.palette = palette;
    this.screen = new Float32Array(graph.count * 2);
    this.depth = new Float32Array(graph.count);
    this.bright = new Float32Array(graph.count);

    /** @param {number} [n] @returns {number[][]} */
    const buckets = (n = o.levels) => Array.from({ length: n }, () => []);
    /** @param {string} rgb @param {number} max @param {number} [n] */
    const styles = (rgb, max, n = o.levels) =>
      Array.from({ length: n }, (_, l) => `rgba(${rgb},${((l / (n - 1)) * max).toFixed(3)})`);

    this.edgeBuckets = buckets();
    this.hiEdgeBuckets = buckets();
    this.nodeBuckets = buckets();
    this.hiNodeBuckets = buckets();
    this.actBuckets = buckets(o.activityLevels);

    this.edgeStyles = styles(palette.fg, o.edgeAlpha);
    this.hiEdgeStyles = styles(palette.accent, o.hiEdgeAlpha);
    this.nodeStyles = styles(palette.fg, o.nodeAlpha);
    this.hiNodeStyles = styles(palette.accent, o.hiNodeAlpha);
    this.actStyles = styles(palette.accent, 1, o.activityLevels);

    // Outputs other layers read (overlay frame, leader line, stats)
    this.bounds = { minX: 0, minY: 0, maxX: 0, maxY: 0, valid: false };
    this.focus = { x: 0, y: 0, nodes: 0, links: 0, active: 0, valid: false };
  }

  /**
   * Project and draw the graph. Afterwards `screen`, `depth`, `bounds` and
   * `focus` hold this frame's results for other layers.
   * @param {CanvasRenderingContext2D} ctx
   * @param {import("../math/mat4.js").Mat4} mvp
   * @param {import("./project.js").Viewport} view
   * @param {GraphRenderState} s
   */
  render(ctx, mvp, view, s) {
    const g = this.graph;
    const n = g.count;
    const L = this.o.levels - 1;
    const scr = this.screen, dep = this.depth, br = this.bright;
    const grp = g.groups;
    const mask = s.mask;
    const act = s.activity;
    const dimOthers = mask ? 1 - 0.6 * s.focus : 1;
    const hiBoost = 0.4 + 0.6 * s.focus;

    projectPoints(mvp, g.positions, n, scr, dep, view);

    // ── per-node brightness = depth cue × boot reveal ──────────────────────
    const bounds = this.bounds;
    const focus = this.focus;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    let bestCue = -1, bestI = -1, fNodes = 0, fActive = 0;

    for (let i = 0; i < n; i++) {
      const r = s.reveal >= 1 ? 1 : smoothstep(g.reveal[i], g.reveal[i] + 0.08, s.reveal);
      const cue = 0.07 + 0.93 * (1 - dep[i]) ** 1.4; // near = bright, far = ghostly
      br[i] = cue * r;
      if (r <= 0) continue;

      const x = scr[i * 2], y = scr[i * 2 + 1];
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;

      if (mask & bit(grp[i])) {
        if (cue > bestCue) { bestCue = cue; bestI = i; } // foremost node = leader anchor
        fNodes++;
        if (act && act[i] > 0.1) fActive++;
      }
    }
    bounds.valid = minX < maxX;
    bounds.minX = minX; bounds.minY = minY; bounds.maxX = maxX; bounds.maxY = maxY;
    focus.valid = bestI >= 0;
    if (focus.valid) {
      focus.x = scr[bestI * 2];
      focus.y = scr[bestI * 2 + 1];
    }
    focus.nodes = fNodes;
    focus.active = fActive;

    // ── bucket edges ────────────────────────────────────────────────────────
    for (const l of this.edgeBuckets) l.length = 0;
    for (const l of this.hiEdgeBuckets) l.length = 0;
    const E = g.edges, W = g.edgeWeight;
    let fLinks = 0;
    for (let k = 0; k < g.edgeCount; k++) {
      const a = E[k * 2], c = E[k * 2 + 1];
      const ba = br[a], bc = br[c];
      if (ba <= 0 || bc <= 0) continue;
      let v = (ba + bc) * 0.5 * W[k];
      const hi = mask & bit(grp[a]) && mask & bit(grp[c]);
      if (hi) {
        v *= hiBoost;
        fLinks++;
      } else v *= dimOthers;
      const lvl = Math.round(v * L);
      if (lvl > 0) (hi ? this.hiEdgeBuckets : this.edgeBuckets)[lvl].push(k);
    }
    focus.links = fLinks;

    ctx.lineWidth = s.lineWidth ?? 1;
    this.#strokeEdges(ctx, this.edgeBuckets, this.edgeStyles);

    // ── nodes ───────────────────────────────────────────────────────────────
    for (const l of this.nodeBuckets) l.length = 0;
    for (const l of this.hiNodeBuckets) l.length = 0;
    for (let i = 0; i < n; i++) {
      if (br[i] <= 0) continue;
      const hi = mask & bit(grp[i]);
      const lvl = Math.round(br[i] * (hi ? hiBoost : dimOthers) * L);
      if (lvl > 0) (hi ? this.hiNodeBuckets : this.nodeBuckets)[lvl].push(i);
    }
    this.#fillNodes(ctx, this.nodeBuckets, this.nodeStyles);

    // Highlights + activity on top, additively blended so overlaps glow.
    ctx.globalCompositeOperation = "lighter";
    this.#strokeEdges(ctx, this.hiEdgeBuckets, this.hiEdgeStyles);
    this.#fillNodes(ctx, this.hiNodeBuckets, this.hiNodeStyles);
    if (act) this.#activity(ctx, act);
    ctx.globalCompositeOperation = "source-over";
  }

  /** @param {CanvasRenderingContext2D} ctx @param {number[][]} levels @param {string[]} styleList */
  #strokeEdges(ctx, levels, styleList) {
    const scr = this.screen, E = this.graph.edges;
    for (let l = 1; l < levels.length; l++) {
      const list = levels[l];
      if (!list.length) continue;
      ctx.strokeStyle = styleList[l];
      ctx.beginPath();
      for (const k of list) {
        const a = E[k * 2] * 2, c = E[k * 2 + 1] * 2;
        ctx.moveTo(scr[a], scr[a + 1]);
        ctx.lineTo(scr[c], scr[c + 1]);
      }
      ctx.stroke();
    }
  }

  /** @param {CanvasRenderingContext2D} ctx @param {number[][]} levels @param {string[]} styleList */
  #fillNodes(ctx, levels, styleList) {
    const scr = this.screen, dep = this.depth;
    for (let l = 1; l < levels.length; l++) {
      const list = levels[l];
      if (!list.length) continue;
      ctx.fillStyle = styleList[l];
      for (const i of list) {
        const size = 0.8 + 1.8 * (1 - dep[i]); // perspective-ish point size
        ctx.fillRect(scr[i * 2] - size / 2, scr[i * 2 + 1] - size / 2, size, size);
      }
    }
  }

  // Nodes a pulse just passed through flash in the accent colour. Bucketed like
  // everything else: a handful of fillStyle changes instead of one per node.
  /** @param {CanvasRenderingContext2D} ctx @param {Float32Array} act */
  #activity(ctx, act) {
    const scr = this.screen, br = this.bright, buckets = this.actBuckets;
    const L = buckets.length - 1;
    for (const l of buckets) l.length = 0;
    for (let i = 0; i < act.length; i++) {
      const a = act[i];
      if (a < 0.03 || br[i] <= 0) continue;
      const lvl = Math.round(a * br[i] * L);
      if (lvl > 0) buckets[lvl].push(i);
    }
    for (let l = 1; l <= L; l++) {
      const list = buckets[l];
      if (!list.length) continue;
      ctx.fillStyle = this.actStyles[l];
      for (const i of list) {
        const size = 1.5 + 3.5 * act[i];
        ctx.fillRect(scr[i * 2] - size / 2, scr[i * 2 + 1] - size / 2, size, size);
      }
    }
  }
}
