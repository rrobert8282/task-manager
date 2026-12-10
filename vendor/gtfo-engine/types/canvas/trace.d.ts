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
export function decimate(ring: import("../data/ring.js").Ring, window: number, columns: number, outMin: Float32Array, outMax: Float32Array): number;
/** Keeps its scratch buffers, so drawing allocates nothing per frame. */
export class TraceRenderer {
    /** @private */
    private lo;
    /** @private */
    private hi;
    /**
     * @param {CanvasRenderingContext2D} ctx
     * @param {Rect} r
     * @param {readonly Series[]} series
     * @param {TraceOptions} o
     * @param {import("./palette.js").Palette} p
     */
    draw(ctx: CanvasRenderingContext2D, r: Rect, series: readonly Series[], o: TraceOptions, p: import("./palette.js").Palette): void;
}
export type Rect = {
    x: number;
    y: number;
    w: number;
    h: number;
};
export type Series = {
    ring: import("../data/ring.js").Ring;
    /**
     * "r, g, b"
     */
    rgb: string;
    alpha?: number | undefined;
};
export type Threshold = {
    value: number;
    rgb: string;
    label?: string | undefined;
};
export type TraceOptions = {
    /**
     * how many of the newest samples span the full width
     */
    window: number;
    min: number;
    max: number;
    thresholds?: readonly Threshold[] | undefined;
    /**
     * horizontal grid divisions (default 4)
     */
    divisions?: number | undefined;
    label?: string | undefined;
};
