export class GraphRenderer {
    /**
     * @param {import("../geometry/graph.js").Graph} graph
     * @param {{ fg: string, accent: string }} palette "r, g, b" strings (see readPalette)
     * @param {GraphRendererOptions} [options]
     */
    constructor(graph: import("../geometry/graph.js").Graph, palette: {
        fg: string;
        accent: string;
    }, options?: GraphRendererOptions);
    o: {
        /**
         * brightness steps edges/nodes are batched into (16)
         */
        levels: number;
        /**
         * brightest plain edge (0.5, tuned for hairlines)
         */
        edgeAlpha: number;
        /**
         * (0.9)
         */
        nodeAlpha: number;
        /**
         * highlighted groups (1)
         */
        hiEdgeAlpha: number;
        /**
         * (1)
         */
        hiNodeAlpha: number;
        /**
         * steps for activity flashes (8)
         */
        activityLevels: number;
    };
    graph: import("../geometry/graph.js").Graph;
    palette: {
        fg: string;
        accent: string;
    };
    screen: Float32Array<ArrayBuffer>;
    depth: Float32Array<ArrayBuffer>;
    bright: Float32Array<ArrayBuffer>;
    edgeBuckets: number[][];
    hiEdgeBuckets: number[][];
    nodeBuckets: number[][];
    hiNodeBuckets: number[][];
    actBuckets: number[][];
    edgeStyles: string[];
    hiEdgeStyles: string[];
    nodeStyles: string[];
    hiNodeStyles: string[];
    actStyles: string[];
    bounds: {
        minX: number;
        minY: number;
        maxX: number;
        maxY: number;
        valid: boolean;
    };
    focus: {
        x: number;
        y: number;
        nodes: number;
        links: number;
        active: number;
        valid: boolean;
    };
    /**
     * Project and draw the graph. Afterwards `screen`, `depth`, `bounds` and
     * `focus` hold this frame's results for other layers.
     * @param {CanvasRenderingContext2D} ctx
     * @param {import("../math/mat4.js").Mat4} mvp
     * @param {import("./project.js").Viewport} view
     * @param {GraphRenderState} s
     */
    render(ctx: CanvasRenderingContext2D, mvp: import("../math/mat4.js").Mat4, view: import("./project.js").Viewport, s: GraphRenderState): void;
    #private;
}
export type GraphRendererOptions = {
    /**
     * brightness steps edges/nodes are batched into (16)
     */
    levels?: number | undefined;
    /**
     * brightest plain edge (0.5, tuned for hairlines)
     */
    edgeAlpha?: number | undefined;
    /**
     * (0.9)
     */
    nodeAlpha?: number | undefined;
    /**
     * highlighted groups (1)
     */
    hiEdgeAlpha?: number | undefined;
    /**
     * (1)
     */
    hiNodeAlpha?: number | undefined;
    /**
     * steps for activity flashes (8)
     */
    activityLevels?: number | undefined;
};
export type GraphRenderState = {
    /**
     * boot progress 0..1
     */
    reveal: number;
    /**
     * group bitmask to highlight (0 = none)
     */
    mask: number;
    /**
     * 0..1, how strongly the highlight applies
     */
    focus: number;
    /**
     * per-node 0..1 flashes (Pulses.activity)
     */
    activity?: Float32Array<ArrayBufferLike> | null | undefined;
    /**
     * edge width; pass Frame.hair for hairlines
     */
    lineWidth?: number | undefined;
};
