// Scalar helpers: clamping, interpolation, easing, smoothing.

/** @param {number} v @param {number} lo @param {number} hi @returns {number} */
export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

/** @param {number} a @param {number} b @param {number} t @returns {number} */
export const lerp = (a, b, t) => a + (b - a) * t;

/**
 * Where v sits between a and b, as 0..1 (not clamped).
 * @param {number} a @param {number} b @param {number} v @returns {number}
 */
export const unlerp = (a, b, v) => (b === a ? 0 : (v - a) / (b - a));

/** @param {number} e0 @param {number} e1 @param {number} x @returns {number} */
export function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** @param {number} t @returns {number} */
export const easeOutCubic = (t) => 1 - (1 - t) ** 3;

/** @param {number} t @returns {number} */
export const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * Frame-rate independent smoothing toward a target.
 * lambda ≈ "how many times per second it closes most of the gap".
 * @param {number} current @param {number} target @param {number} lambda @param {number} dt seconds
 * @returns {number}
 */
export const damp = (current, target, lambda, dt) => lerp(current, target, 1 - Math.exp(-lambda * dt));
