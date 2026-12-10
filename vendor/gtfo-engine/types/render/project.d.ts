/**
 * @typedef {object} Viewport
 * @property {number} cx where NDC (0, 0) lands on screen (lets an object sit off-centre)
 * @property {number} cy
 * @property {number} scale pixels per NDC unit
 * @property {number} depthNear W mapped to depth 0 (closest)
 * @property {number} depthFar W mapped to depth 1 (farthest)
 */
/**
 * @param {import("../math/mat4.js").Mat4} mvp
 * @param {ArrayLike<number>} src x y z per point
 * @param {number} count
 * @param {Float32Array} outXY screen x y per point (CSS px)
 * @param {Float32Array} outDepth 0 (near) .. 1 (far) per point
 * @param {Viewport} view
 */
export function projectPoints(mvp: import("../math/mat4.js").Mat4, src: ArrayLike<number>, count: number, outXY: Float32Array, outDepth: Float32Array, view: Viewport): void;
export type Viewport = {
    /**
     * where NDC (0, 0) lands on screen (lets an object sit off-centre)
     */
    cx: number;
    cy: number;
    /**
     * pixels per NDC unit
     */
    scale: number;
    /**
     * W mapped to depth 0 (closest)
     */
    depthNear: number;
    /**
     * W mapped to depth 1 (farthest)
     */
    depthFar: number;
};
