/**
 * Corner brackets around a box: ⌜ ⌝ ⌞ ⌟
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x @param {number} y @param {number} w @param {number} h
 * @param {number} [len] arm length
 */
export function brackets(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, len?: number): void;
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
export function ruler(ctx: CanvasRenderingContext2D, x: number, y: number, length: number, { step, major, short, long, vertical, dir }?: RulerOptions): void;
/**
 * Segmented ring with ticks, filled clockwise from 12 o'clock up to `progress`
 * (gauges, countdowns). The empty part is drawn with `dimStyle`.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} cx @param {number} cy @param {number} r @param {number} progress 0..1
 * @param {{ ticks?: number, len?: number, onStyle: string, dimStyle: string }} options
 */
export function tickRing(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, progress: number, { ticks, len, onStyle, dimStyle }: {
    ticks?: number;
    len?: number;
    onStyle: string;
    dimStyle: string;
}): void;
/**
 * Leader line: from an anchor, diagonally to an elbow, then flat to the label.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} ax anchor @param {number} ay
 * @param {number} ex elbow @param {number} ey
 * @param {number} lx where the flat part ends
 */
export function leader(ctx: CanvasRenderingContext2D, ax: number, ay: number, ex: number, ey: number, lx: number): void;
/**
 * Dashed horizontal line, e.g. a threshold.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x0 @param {number} x1 @param {number} y
 * @param {number} [dash] @param {number} [gap]
 */
export function dashedH(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, dash?: number, gap?: number): void;
export type RulerOptions = {
    /**
     * px between ticks (default 8)
     */
    step?: number | undefined;
    /**
     * every n-th tick is long (default 5)
     */
    major?: number | undefined;
    /**
     * short tick length (default 3)
     */
    short?: number | undefined;
    /**
     * long tick length (default 7)
     */
    long?: number | undefined;
    vertical?: boolean | undefined;
    /**
     * side the ticks grow toward: 1 = down/right, -1 = up/left
     */
    dir?: 1 | -1 | undefined;
};
