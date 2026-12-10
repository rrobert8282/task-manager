export class Overlay {
    /**
     * @param {{ fg: string, accent: string }} palette
     * @param {OverlayOptions} [options]
     */
    constructor(palette: {
        fg: string;
        accent: string;
    }, options?: OverlayOptions);
    o: {
        /**
         * ring height in the object's local space (-0.74)
         */
        ringY: number;
        /**
         * ring radius (0.88)
         */
        ringR: number;
        /**
         * where the dashed vertical axis ends (0.6)
         */
        axisTop: number;
        /**
         * px between the object's screen bounds and the brackets (30)
         */
        framePad: number;
        /**
         * brightness multiplier for the hairline ring (1.3)
         */
        ringAlpha: number;
        /**
         * canvas font for labels
         */
        font: string;
    };
    p: {
        fg: string;
        accent: string;
    };
    count: number;
    geo: Float32Array<ArrayBuffer>;
    screen: Float32Array<ArrayBuffer>;
    depth: Float32Array<ArrayBuffer>;
    pts: Float32Array<ArrayBuffer>;
    ptsScreen: Float32Array<ArrayBuffer>;
    ptsDepth: Float32Array<ArrayBuffer>;
    tmp: Float32Array<ArrayBuffer>;
    /** @type {number[][]} ring pieces by brightness, refilled each frame */
    levels: number[][];
    /** @type {{ l: number, t: number, r: number, b: number } | null} smoothed bounds */
    frame: {
        l: number;
        t: number;
        r: number;
        b: number;
    } | null;
    /** @type {{ x: number, y: number } | null} smoothed focus point */
    leader: {
        x: number;
        y: number;
    } | null;
    /** @param {CanvasRenderingContext2D} ctx @param {OverlayFrame} f */
    draw(ctx: CanvasRenderingContext2D, f: OverlayFrame): void;
    #private;
}
export type OverlayOptions = {
    /**
     * ring height in the object's local space (-0.74)
     */
    ringY?: number | undefined;
    /**
     * ring radius (0.88)
     */
    ringR?: number | undefined;
    /**
     * where the dashed vertical axis ends (0.6)
     */
    axisTop?: number | undefined;
    /**
     * px between the object's screen bounds and the brackets (30)
     */
    framePad?: number | undefined;
    /**
     * brightness multiplier for the hairline ring (1.3)
     */
    ringAlpha?: number | undefined;
    /**
     * canvas font for labels
     */
    font?: string | undefined;
};
export type OverlayFrame = {
    /**
     * world → clip (no model rotation)
     */
    vp: import("../math/mat4.js").Mat4;
    view: import("./project.js").Viewport;
    /**
     * seconds
     */
    dt: number;
    /**
     * seconds
     */
    time: number;
    /**
     * the object's rotation, radians
     */
    yaw: number;
    /**
     * boot progress 0..1
     */
    reveal: number;
    /**
     * object's screen bounds
     */
    bounds: {
        minX: number;
        minY: number;
        maxX: number;
        maxY: number;
        valid: boolean;
    };
    /**
     * 0..1
     */
    focus: number;
    /**
     * leader anchor
     */
    focusPoint?: {
        x: number;
        y: number;
        valid: boolean;
    } | null | undefined;
    /**
     * [topLeft, topRight, bottomLeft, bottomRight]
     */
    corners?: (string | null)[] | undefined;
    leader?: false | {
        label: string;
        lines?: string[];
    } | null | undefined;
    width: number;
    height: number;
    /**
     * ring line width (Frame.hair)
     */
    lineWidth?: number | undefined;
};
