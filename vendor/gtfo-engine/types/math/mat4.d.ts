/** @typedef {Float32Array} Mat4 */
/** @typedef {readonly [number, number, number]} Vec3 */
/** @returns {Mat4} */
export function identity(): Mat4;
/**
 * a × b. `out` may alias `a` or `b`.
 * @param {Mat4} a @param {Mat4} b @param {Mat4} [out]
 * @returns {Mat4}
 */
export function multiply(a: Mat4, b: Mat4, out?: Mat4): Mat4;
/**
 * chain(a, b, c, …) = a × b × c … (the rightmost is applied first).
 * @param {...Mat4} ms
 * @returns {Mat4}
 */
export function chain(...ms: Mat4[]): Mat4;
/** @param {number} x @param {number} y @param {number} z @returns {Mat4} */
export function translation(x: number, y: number, z: number): Mat4;
/** @param {number} x @param {number} [y] @param {number} [z] @returns {Mat4} */
export function scaling(x: number, y?: number, z?: number): Mat4;
/** @param {number} a radians @returns {Mat4} */
export function rotationX(a: number): Mat4;
/** @param {number} a radians @returns {Mat4} */
export function rotationY(a: number): Mat4;
/** @param {number} a radians @returns {Mat4} */
export function rotationZ(a: number): Mat4;
/**
 * Perspective projection. After it, divide x and y by w (w ends up = distance
 * in front of the camera): that division is what makes far things small.
 * @param {number} fovY radians @param {number} aspect @param {number} near @param {number} far
 * @returns {Mat4}
 */
export function perspective(fovY: number, aspect: number, near: number, far: number): Mat4;
/**
 * View matrix: moves the world so the camera sits at the origin looking down
 * -Z. Built from the camera's own axes (x = right, y = up, z = back).
 * @param {Vec3} eye @param {Vec3} target @param {Vec3} up
 * @returns {Mat4}
 */
export function lookAt(eye: Vec3, target: Vec3, up: Vec3): Mat4;
/**
 * Applies m to point (x, y, z, 1) and writes x, y, z into out at offset o.
 * @param {Mat4} m @param {number} x @param {number} y @param {number} z
 * @param {Float32Array} out @param {number} o
 */
export function transformPoint(m: Mat4, x: number, y: number, z: number, out: Float32Array, o: number): void;
export type Mat4 = Float32Array;
export type Vec3 = readonly [number, number, number];
