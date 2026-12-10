// Hand-rolled 3D math. No 3D library: a matrix is a plain column-major
// Float32Array (the layout WebGL expects), element (row r, col c) = m[c * 4 + r].
//
//   | m0  m4  m8  m12 |   m12..m14 = translation
//   | m1  m5  m9  m13 |   upper-left 3×3 = rotation / scale
//   | m2  m6  m10 m14 |   bottom row = projection (w)
//   | m3  m7  m11 m15 |
//
// Composition reads right-to-left: multiply(A, B) applied to p == A(B(p)).
// Functions that build a matrix allocate one; pass `out` to multiply() to
// reuse a buffer every frame.

/** @typedef {Float32Array} Mat4 */
/** @typedef {readonly [number, number, number]} Vec3 */

/** @returns {Mat4} */
export function identity() {
  const m = new Float32Array(16);
  m[0] = m[5] = m[10] = m[15] = 1;
  return m;
}

/**
 * a × b. `out` may alias `a` or `b`.
 * @param {Mat4} a @param {Mat4} b @param {Mat4} [out]
 * @returns {Mat4}
 */
export function multiply(a, b, out = new Float32Array(16)) {
  // Read everything first so `out` may alias `a` or `b`.
  const a0 = a[0], a1 = a[1], a2 = a[2], a3 = a[3];
  const a4 = a[4], a5 = a[5], a6 = a[6], a7 = a[7];
  const a8 = a[8], a9 = a[9], a10 = a[10], a11 = a[11];
  const a12 = a[12], a13 = a[13], a14 = a[14], a15 = a[15];
  for (let c = 0; c < 4; c++) {
    const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
    out[c * 4] = a0 * b0 + a4 * b1 + a8 * b2 + a12 * b3;
    out[c * 4 + 1] = a1 * b0 + a5 * b1 + a9 * b2 + a13 * b3;
    out[c * 4 + 2] = a2 * b0 + a6 * b1 + a10 * b2 + a14 * b3;
    out[c * 4 + 3] = a3 * b0 + a7 * b1 + a11 * b2 + a15 * b3;
  }
  return out;
}

/**
 * chain(a, b, c, …) = a × b × c … (the rightmost is applied first).
 * @param {...Mat4} ms
 * @returns {Mat4}
 */
export function chain(...ms) {
  let out = identity();
  for (const m of ms) out = multiply(out, m);
  return out;
}

/** @param {number} x @param {number} y @param {number} z @returns {Mat4} */
export function translation(x, y, z) {
  const m = identity();
  m[12] = x;
  m[13] = y;
  m[14] = z;
  return m;
}

/** @param {number} x @param {number} [y] @param {number} [z] @returns {Mat4} */
export function scaling(x, y = x, z = x) {
  const m = identity();
  m[0] = x;
  m[5] = y;
  m[10] = z;
  return m;
}

/** @param {number} a radians @returns {Mat4} */
export function rotationX(a) {
  const m = identity();
  m[5] = m[10] = Math.cos(a);
  m[6] = Math.sin(a);
  m[9] = -m[6];
  return m;
}

/** @param {number} a radians @returns {Mat4} */
export function rotationY(a) {
  const m = identity();
  m[0] = m[10] = Math.cos(a);
  m[8] = Math.sin(a);
  m[2] = -m[8];
  return m;
}

/** @param {number} a radians @returns {Mat4} */
export function rotationZ(a) {
  const m = identity();
  m[0] = m[5] = Math.cos(a);
  m[1] = Math.sin(a);
  m[4] = -m[1];
  return m;
}

/**
 * Perspective projection. After it, divide x and y by w (w ends up = distance
 * in front of the camera): that division is what makes far things small.
 * @param {number} fovY radians @param {number} aspect @param {number} near @param {number} far
 * @returns {Mat4}
 */
export function perspective(fovY, aspect, near, far) {
  const f = 1 / Math.tan(fovY / 2);
  const m = new Float32Array(16);
  m[0] = f / aspect;
  m[5] = f;
  m[10] = (far + near) / (near - far);
  m[11] = -1;
  m[14] = (2 * far * near) / (near - far);
  return m;
}

/** @param {Vec3} a @param {Vec3} b @returns {Vec3} */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** @param {Vec3} a @param {Vec3} b */
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** @param {Vec3} a @param {Vec3} b @returns {Vec3} */
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** @param {Vec3} v @returns {Vec3} */
const normalize = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

/**
 * View matrix: moves the world so the camera sits at the origin looking down
 * -Z. Built from the camera's own axes (x = right, y = up, z = back).
 * @param {Vec3} eye @param {Vec3} target @param {Vec3} up
 * @returns {Mat4}
 */
export function lookAt(eye, target, up) {
  const z = normalize(sub(eye, target));
  const x = normalize(cross(up, z));
  const y = cross(z, x);
  const m = identity();
  m[0] = x[0]; m[4] = x[1]; m[8] = x[2]; m[12] = -dot(x, eye);
  m[1] = y[0]; m[5] = y[1]; m[9] = y[2]; m[13] = -dot(y, eye);
  m[2] = z[0]; m[6] = z[1]; m[10] = z[2]; m[14] = -dot(z, eye);
  return m;
}

/**
 * Applies m to point (x, y, z, 1) and writes x, y, z into out at offset o.
 * @param {Mat4} m @param {number} x @param {number} y @param {number} z
 * @param {Float32Array} out @param {number} o
 */
export function transformPoint(m, x, y, z, out, o) {
  out[o] = m[0] * x + m[4] * y + m[8] * z + m[12];
  out[o + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
  out[o + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
}
