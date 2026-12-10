// Signals that random-walk along a graph's edges. When a pulse reaches a node,
// that node's `activity` spikes to 1 and decays; GraphRenderer draws activity
// as an accent flash.
import { bit } from "../geometry/graph.js";

/**
 * @typedef {object} PulsesOptions
 * @property {number} [max] pulses alive at once (40)
 * @property {number} [rate] spawns per second (6)
 * @property {number} [focusRate] spawns per second while a group is focused (16)
 * @property {[number, number]} [speed] world units per second, min/max
 * @property {[number, number]} [hops] edges walked before fading out, min/max
 * @property {number} [decay] activity decay per second (2.8)
 * @property {number} [levels] brightness steps the trails are batched into (8)
 */

/** @typedef {{ edge: number, from: number, to: number, t: number, speed: number, hops: number, focused: boolean }} Pulse */

/** @type {Required<PulsesOptions>} */
const DEFAULTS = {
  max: 40,          // pulses alive at once
  rate: 6,          // spawns per second
  focusRate: 16,    // spawns per second while a group is focused
  speed: [0.55, 1.05], // world units per second
  hops: [3, 10],    // edges walked before fading out
  decay: 2.8,       // activity decay per second
  levels: 8,        // brightness steps the trails are batched into
};

export class Pulses {
  /**
   * @param {import("../geometry/graph.js").Graph} graph
   * @param {() => number} rng 0..1 source, e.g. mulberry32(seed)
   * @param {PulsesOptions} [options]
   */
  constructor(graph, rng, options = {}) {
    this.o = { ...DEFAULTS, ...options };
    this.graph = graph;
    this.rng = rng;
    /** @type {Pulse[]} */
    this.list = [];
    this.activity = new Float32Array(graph.count);
    this.timer = 0;
    /** @type {Map<number, number[]>} */
    this.maskCache = new Map();
    /** @type {Pulse[][]} */
    this.trails = Array.from({ length: this.o.levels }, () => []);
  }

  /** @param {number} mask */
  #nodesFor(mask) {
    const cached = this.maskCache.get(mask);
    if (cached) return cached;
    /** @type {number[]} */
    const nodes = [];
    this.graph.groupNodes.forEach((list, id) => {
      if (mask & bit(id)) for (const i of list) nodes.push(i);
    });
    this.maskCache.set(mask, nodes);
    return nodes;
  }

  /** Random edge out of `node`, other than `skip`. -1 if there is none. @param {number} node @param {number} skip */
  #pickEdge(node, skip) {
    const { adjStart, adjEdges } = this.graph;
    const s = adjStart[node], e = adjStart[node + 1];
    let n = e - s;
    let hasSkip = false;
    for (let k = s; k < e; k++) if (adjEdges[k] === skip) { hasSkip = true; break; }
    if (hasSkip) n--;
    if (n <= 0) return -1;
    let pick = Math.floor(this.rng() * n);
    for (let k = s; k < e; k++) {
      if (adjEdges[k] === skip) continue;
      if (pick-- === 0) return adjEdges[k];
    }
    return -1;
  }

  /** @param {number} edge @param {number} node */
  #other(edge, node) {
    const E = this.graph.edges;
    return E[edge * 2] === node ? E[edge * 2 + 1] : E[edge * 2];
  }

  /** @param {number} mask */
  #spawn(mask) {
    const { o, rng } = this;
    const pool = mask ? this.#nodesFor(mask) : null;
    const node = pool?.length ? pool[Math.floor(rng() * pool.length)] : Math.floor(rng() * this.graph.count);
    const edge = this.#pickEdge(node, -1);
    if (edge < 0) return;
    this.list.push({
      edge, from: node, to: this.#other(edge, node), t: 0,
      speed: o.speed[0] + rng() * (o.speed[1] - o.speed[0]),
      hops: o.hops[0] + Math.floor(rng() * (o.hops[1] - o.hops[0])),
      focused: !!mask,
    });
  }

  /**
   * @param {number} dt seconds
   * @param {number} mask group bitmask: pulses start there, and spawn faster
   * @param {boolean} [enabled] false = only decay activity (e.g. during boot)
   */
  update(dt, mask, enabled = true) {
    const act = this.activity;
    const decay = Math.exp(-dt * this.o.decay);
    for (let i = 0; i < act.length; i++) act[i] *= decay;
    if (!enabled) return;

    const rate = mask ? this.o.focusRate : this.o.rate;
    this.timer -= dt;
    while (this.timer < 0) {
      this.timer += 1 / rate;
      if (this.list.length < this.o.max) this.#spawn(mask);
    }

    const len = this.graph.edgeLength;
    for (let p = this.list.length - 1; p >= 0; p--) {
      const pulse = this.list[p];
      pulse.t += (dt * pulse.speed) / len[pulse.edge];
      while (pulse.t >= 1) {
        act[pulse.to] = 1;
        const next = --pulse.hops > 0 ? this.#pickEdge(pulse.to, pulse.edge) : -1;
        if (next < 0) { this.list.splice(p, 1); break; }
        pulse.from = pulse.to;
        pulse.edge = next;
        pulse.to = this.#other(next, pulse.from);
        pulse.t -= 1;
      }
    }
  }

  // Interpolating in screen space is not perspective-correct, but on edges
  // this short the error is invisible, and it's free.
  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {Float32Array} screen projected x y per node (GraphRenderer.screen)
   * @param {Float32Array} depth 0..1 per node (GraphRenderer.depth)
   * @param {{ accent: string }} palette
   */
  draw(ctx, screen, depth, palette) {
    const trails = this.trails;
    const L = trails.length - 1;
    for (const l of trails) l.length = 0;
    for (const p of this.list) {
      const alpha = (1 - 0.8 * (depth[p.from] + depth[p.to]) * 0.5) * (p.focused ? 1 : 0.55);
      const lvl = Math.round(alpha * L);
      if (lvl > 0) trails[lvl].push(p);
    }

    ctx.globalCompositeOperation = "lighter";
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = ctx.fillStyle = `rgb(${palette.accent})`;
    for (let l = 1; l <= L; l++) {
      const list = trails[l];
      if (!list.length) continue;
      const alpha = l / L;
      ctx.globalAlpha = alpha * 0.6;
      ctx.beginPath();
      for (const p of list) {
        const a = p.from * 2, b = p.to * 2;
        const t0 = Math.max(0, p.t - 0.7);
        ctx.moveTo(screen[a] + (screen[b] - screen[a]) * t0, screen[a + 1] + (screen[b + 1] - screen[a + 1]) * t0);
        ctx.lineTo(screen[a] + (screen[b] - screen[a]) * p.t, screen[a + 1] + (screen[b + 1] - screen[a + 1]) * p.t);
      }
      ctx.stroke();
      ctx.globalAlpha = alpha;
      for (const p of list) {
        const a = p.from * 2, b = p.to * 2;
        const x = screen[a] + (screen[b] - screen[a]) * p.t;
        const y = screen[a + 1] + (screen[b + 1] - screen[a + 1]) * p.t;
        ctx.fillRect(x - 1.25, y - 1.25, 2.5, 2.5);
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }
}
