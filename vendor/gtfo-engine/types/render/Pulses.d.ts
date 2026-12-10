export class Pulses {
    /**
     * @param {import("../geometry/graph.js").Graph} graph
     * @param {() => number} rng 0..1 source, e.g. mulberry32(seed)
     * @param {PulsesOptions} [options]
     */
    constructor(graph: import("../geometry/graph.js").Graph, rng: () => number, options?: PulsesOptions);
    o: {
        /**
         * pulses alive at once (40)
         */
        max: number;
        /**
         * spawns per second (6)
         */
        rate: number;
        /**
         * spawns per second while a group is focused (16)
         */
        focusRate: number;
        /**
         * world units per second, min/max
         */
        speed: [number, number];
        /**
         * edges walked before fading out, min/max
         */
        hops: [number, number];
        /**
         * activity decay per second (2.8)
         */
        decay: number;
        /**
         * brightness steps the trails are batched into (8)
         */
        levels: number;
    };
    graph: import("../geometry/graph.js").Graph;
    rng: () => number;
    /** @type {Pulse[]} */
    list: Pulse[];
    activity: Float32Array<ArrayBuffer>;
    timer: number;
    /** @type {Map<number, number[]>} */
    maskCache: Map<number, number[]>;
    /** @type {Pulse[][]} */
    trails: Pulse[][];
    /**
     * @param {number} dt seconds
     * @param {number} mask group bitmask: pulses start there, and spawn faster
     * @param {boolean} [enabled] false = only decay activity (e.g. during boot)
     */
    update(dt: number, mask: number, enabled?: boolean): void;
    /**
     * @param {CanvasRenderingContext2D} ctx
     * @param {Float32Array} screen projected x y per node (GraphRenderer.screen)
     * @param {Float32Array} depth 0..1 per node (GraphRenderer.depth)
     * @param {{ accent: string }} palette
     */
    draw(ctx: CanvasRenderingContext2D, screen: Float32Array, depth: Float32Array, palette: {
        accent: string;
    }): void;
    #private;
}
export type PulsesOptions = {
    /**
     * pulses alive at once (40)
     */
    max?: number | undefined;
    /**
     * spawns per second (6)
     */
    rate?: number | undefined;
    /**
     * spawns per second while a group is focused (16)
     */
    focusRate?: number | undefined;
    /**
     * world units per second, min/max
     */
    speed?: [number, number] | undefined;
    /**
     * edges walked before fading out, min/max
     */
    hops?: [number, number] | undefined;
    /**
     * activity decay per second (2.8)
     */
    decay?: number | undefined;
    /**
     * brightness steps the trails are batched into (8)
     */
    levels?: number | undefined;
};
export type Pulse = {
    edge: number;
    from: number;
    to: number;
    t: number;
    speed: number;
    hops: number;
    focused: boolean;
};
