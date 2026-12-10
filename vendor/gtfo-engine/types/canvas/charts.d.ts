/** @typedef {import("./trace.js").Rect} Rect */
/** @typedef {import("./palette.js").Palette} Palette */
/**
 * Round up to 1, 2 or 5 × 10^n: a readable axis top.
 * @param {number} v
 * @returns {number}
 */
export function niceMax(v: number): number;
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
export function barPlot(r: Rect): Rect;
/**
 * Bar index under x (CSS px), or null.
 * @param {Rect} r @param {number} n @param {number} x
 * @returns {number | null}
 */
export function barAt(r: Rect, n: number, x: number): number | null;
/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Rect} r
 * @param {readonly number[]} values
 * @param {BarOptions} o
 * @param {Palette} pal
 */
export function drawBars(ctx: CanvasRenderingContext2D, r: Rect, values: readonly number[], o: BarOptions, pal: Palette): void;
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
export function drawLine(ctx: CanvasRenderingContext2D, r: Rect, pts: readonly LinePoint[], o: LineOptions, pal: Palette): void;
export type Rect = import("./trace.js").Rect;
export type Palette = import("./palette.js").Palette;
export type BarOptions = {
    /**
     * label under bar i ('' to skip)
     */
    xLabel: (i: number) => string;
    /**
     * text of the selected bar (top-right)
     */
    format: (v: number) => string;
    selected?: number | null | undefined;
    /**
     * corner caption, top-left
     */
    caption?: string | undefined;
};
export type LinePoint = {
    /**
     * 0..1 across the range
     */
    x: number;
    y: number;
};
export type LineOptions = {
    yMax: number;
    /**
     * dashed reference level
     */
    ref?: {
        value: number;
        label: string;
    } | undefined;
    caption?: string | undefined;
    ticks?: readonly {
        x: number;
        label: string;
    }[] | undefined;
};
