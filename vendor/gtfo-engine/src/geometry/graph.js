// A "graph" is what every renderer in the engine draws: points + edges.
//
//   count        number of nodes
//   positions    Float32Array, x y z per node (local space, roughly unit-sized)
//   groups       Uint8Array, group id 0..31 per node (highlighted with bitmasks)
//   edges        Uint32Array, a b per edge (node indices)
//   edgeWeight   Float32Array, brightness multiplier per edge
//   edgeLength   Float32Array, world length per edge (pulse speed)
//   adjStart     Uint32Array(count + 1)  ┐ compact adjacency ("CSR"): the edges
//   adjEdges     Uint32Array(2·edges)    ┘ of node i are adjEdges[adjStart[i] .. adjStart[i+1]]
//   reveal       Float32Array, 0..1 per node: when it appears during the boot sweep
//   groupNodes   Array of node-index arrays, one per group
//
// Everything is a flat typed array, which keeps memory small and maps 1:1 to
// C structs when the graph is exported to a microcontroller.

/**
 * @typedef {object} Graph
 * @property {number} count
 * @property {Float32Array} positions
 * @property {Uint8Array} groups
 * @property {Uint32Array} edges
 * @property {number} edgeCount
 * @property {Float32Array} edgeWeight
 * @property {Float32Array} edgeLength
 * @property {Uint32Array} adjStart
 * @property {Uint32Array} adjEdges
 * @property {Float32Array} reveal
 * @property {number[][]} groupNodes
 */

/** @param {number} id group id 0..31 @returns {number} its bitmask */
export const bit = (id) => 1 << id;

// Spatial hash: bucket points into cubes of size `radius` so neighbour search
// only looks at 27 cells instead of every point: O(n) instead of O(n²).
// Each node links to its `perNode` nearest neighbours within `radius`.
// `side` (optional, per node): nodes with different non-zero sides never link.
/**
 * @param {ArrayLike<number>} positions x y z per node
 * @param {number} count
 * @param {{ radius?: number, perNode?: number, side?: ArrayLike<number> | null }} [options]
 * @returns {number[]} a b pairs
 */
export function nearestEdges(positions, count, { radius = 0.14, perNode = 3, side = null } = {}) {
  /** @param {number} ix @param {number} iy @param {number} iz */
  const cellKey = (ix, iy, iz) => (ix + 512) * 1048576 + (iy + 512) * 1024 + (iz + 512);
  /** @param {number} v */
  const cell = (v) => Math.floor(v / radius);
  /** @type {Map<number, number[]>} */
  const cells = new Map();
  for (let i = 0; i < count; i++) {
    const k = cellKey(cell(positions[i * 3]), cell(positions[i * 3 + 1]), cell(positions[i * 3 + 2]));
    const list = cells.get(k);
    if (list) list.push(i);
    else cells.set(k, [i]);
  }

  const r2 = radius * radius;
  const seen = new Set();
  /** @type {number[]} */
  const edges = [];
  /** @type {number[]} */
  const near = []; // [d², j] pairs of the current node, kept sorted, at most perNode long

  for (let i = 0; i < count; i++) {
    const x = positions[i * 3], y = positions[i * 3 + 1], z = positions[i * 3 + 2];
    const ix = cell(x), iy = cell(y), iz = cell(z);
    near.length = 0;

    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++)
        for (let dz = -1; dz <= 1; dz++) {
          const list = cells.get(cellKey(ix + dx, iy + dy, iz + dz));
          if (!list) continue;
          for (const j of list) {
            if (j === i) continue;
            if (side && side[i] && side[j] && side[i] !== side[j]) continue;
            const ex = positions[j * 3] - x, ey = positions[j * 3 + 1] - y, ez = positions[j * 3 + 2] - z;
            const d2 = ex * ex + ey * ey + ez * ez;
            if (d2 >= r2) continue;
            // insertion into a tiny sorted list: no per-node array allocations or full sorts
            let p = near.length;
            if (p === perNode * 2) {
              if (d2 >= near[p - 2]) continue;
              p -= 2;
            } else near.push(0, 0);
            while (p > 0 && near[p - 2] > d2) {
              near[p] = near[p - 2];
              near[p + 1] = near[p - 1];
              p -= 2;
            }
            near[p] = d2;
            near[p + 1] = j;
          }
        }

    for (let c = 1; c < near.length; c += 2) {
      const j = near[c];
      const a = i < j ? i : j, b = i < j ? j : i;
      const key = a * count + b;
      if (!seen.has(key)) {
        seen.add(key);
        edges.push(a, b);
      }
    }
  }
  return edges;
}

// Order nodes for a boot "scan": sweep along `axis` (0 x, 1 y, 2 z) with a
// little noise. Returns 0..~0.95 per node.
/**
 * @param {ArrayLike<number>} positions @param {number} count @param {() => number} rng
 * @param {number} [axis] @param {number} [noise]
 * @returns {Float32Array}
 */
export function sweepOrder(positions, count, rng, axis = 1, noise = 0.1) {
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < count; i++) {
    const v = positions[i * 3 + axis];
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  const out = new Float32Array(count);
  const span = hi - lo || 1;
  for (let i = 0; i < count; i++) {
    out[i] = ((positions[i * 3 + axis] - lo) / span) * (1 - noise * 1.5) + rng() * noise;
  }
  return out;
}

/**
 * Pack plain arrays into the typed-array graph described at the top.
 * @param {{ positions: ArrayLike<number>, groups: ArrayLike<number>, edges: ArrayLike<number>,
 *   weights?: ArrayLike<number>, reveal?: Float32Array, groupCount?: number }} input
 * @returns {Graph}
 */
export function createGraph({ positions, groups, edges, weights, reveal, groupCount = 32 }) {
  const count = groups.length;
  const pos = positions instanceof Float32Array ? positions : Float32Array.from(positions);
  const E = Uint32Array.from(edges);
  const edgeCount = E.length / 2;
  const edgeWeight = weights ? Float32Array.from(weights) : new Float32Array(edgeCount).fill(1);
  const edgeLength = new Float32Array(edgeCount);

  const adjStart = new Uint32Array(count + 1);
  for (let k = 0; k < E.length; k++) adjStart[E[k] + 1]++;
  for (let i = 0; i < count; i++) adjStart[i + 1] += adjStart[i];
  const adjEdges = new Uint32Array(E.length);
  const fill = adjStart.slice(0, count);

  for (let k = 0; k < edgeCount; k++) {
    const a = E[k * 2], b = E[k * 2 + 1];
    edgeLength[k] = Math.hypot(pos[a * 3] - pos[b * 3], pos[a * 3 + 1] - pos[b * 3 + 1], pos[a * 3 + 2] - pos[b * 3 + 2]);
    adjEdges[fill[a]++] = k;
    adjEdges[fill[b]++] = k;
  }

  const g = groups instanceof Uint8Array ? groups : Uint8Array.from(groups);
  /** @type {number[][]} */
  const groupNodes = Array.from({ length: groupCount }, () => []);
  for (let i = 0; i < count; i++) groupNodes[g[i]].push(i);

  return {
    count,
    positions: pos,
    groups: g,
    edges: E,
    edgeCount,
    edgeWeight,
    edgeLength,
    adjStart,
    adjEdges,
    reveal: reveal ?? new Float32Array(count),
    groupNodes,
  };
}
