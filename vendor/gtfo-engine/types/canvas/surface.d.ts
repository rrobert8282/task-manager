/**
 * @typedef {object} Frame
 * @property {CanvasRenderingContext2D} ctx already scaled: draw in CSS pixels
 * @property {number} w CSS px
 * @property {number} h CSS px
 * @property {number} dpr backing-store scale in use
 * @property {number} hair line width of one device pixel (1 / dpr)
 * @property {number} t seconds since the first frame
 * @property {number} dt seconds since the last frame (capped at 0.1)
 * @property {import("./palette.js").Palette} palette
 */
/**
 * @typedef {object} SurfaceOptions
 * @property {boolean} [loop] redraw continuously (default false)
 * @property {number} [fps] frame-rate cap for the loop (default 60)
 * @property {number} [maxDpr] upper bound for the backing-store scale (default 2;
 *   1.5 keeps thin lines sharp and fills 44% fewer pixels than 2)
 */
/**
 * @typedef {object} Surface
 * @property {() => void} invalidate redraw on the next frame
 * @property {() => void} destroy stop and remove every listener
 */
/**
 * @param {HTMLCanvasElement} canvas
 * @param {(f: Frame) => void} draw
 * @param {SurfaceOptions} [options]
 * @returns {Surface}
 */
export function createSurface(canvas: HTMLCanvasElement, draw: (f: Frame) => void, { loop, fps, maxDpr }?: SurfaceOptions): Surface;
export type Frame = {
    /**
     * already scaled: draw in CSS pixels
     */
    ctx: CanvasRenderingContext2D;
    /**
     * CSS px
     */
    w: number;
    /**
     * CSS px
     */
    h: number;
    /**
     * backing-store scale in use
     */
    dpr: number;
    /**
     * line width of one device pixel (1 / dpr)
     */
    hair: number;
    /**
     * seconds since the first frame
     */
    t: number;
    /**
     * seconds since the last frame (capped at 0.1)
     */
    dt: number;
    palette: import("./palette.js").Palette;
};
export type SurfaceOptions = {
    /**
     * redraw continuously (default false)
     */
    loop?: boolean | undefined;
    /**
     * frame-rate cap for the loop (default 60)
     */
    fps?: number | undefined;
    /**
     * upper bound for the backing-store scale (default 2;
     * 1.5 keeps thin lines sharp and fills 44% fewer pixels than 2)
     */
    maxDpr?: number | undefined;
};
export type Surface = {
    /**
     * redraw on the next frame
     */
    invalidate: () => void;
    /**
     * stop and remove every listener
     */
    destroy: () => void;
};
