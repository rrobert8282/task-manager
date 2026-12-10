/**
 * @param {ArrayLike<number>} positions x y z per node
 * @param {number} count
 * @param {{ radius?: number, perNode?: number, side?: ArrayLike<number> | null }} [options]
 * @returns {number[]} a b pairs
 */
export function nearestEdges(positions: ArrayLike<number>, count: number, { radius, perNode, side }?: {
    radius?: number;
    perNode?: number;
    side?: ArrayLike<number> | null;
}): number[];
/**
 * @param {ArrayLike<number>} positions @param {number} count @param {() => number} rng
 * @param {number} [axis] @param {number} [noise]
 * @returns {Float32Array}
 */
export function sweepOrder(positions: ArrayLike<number>, count: number, rng: () => number, axis?: number, noise?: number): Float32Array;
/**
 * Pack plain arrays into the typed-array graph described at the top.
 * @param {{ positions: ArrayLike<number>, groups: ArrayLike<number>, edges: ArrayLike<number>,
 *   weights?: ArrayLike<number>, reveal?: Float32Array, groupCount?: number }} input
 * @returns {Graph}
 */
export function createGraph({ positions, groups, edges, weights, reveal, groupCount }: {
    positions: ArrayLike<number>;
    groups: ArrayLike<number>;
    edges: ArrayLike<number>;
    weights?: ArrayLike<number>;
    reveal?: Float32Array;
    groupCount?: number;
}): Graph;
export function bit(id: number): number;
export type Graph = {
    count: number;
    positions: Float32Array;
    groups: Uint8Array;
    edges: Uint32Array;
    edgeCount: number;
    edgeWeight: Float32Array;
    edgeLength: Float32Array;
    adjStart: Uint32Array;
    adjEdges: Uint32Array;
    reveal: Float32Array;
    groupNodes: number[][];
};
