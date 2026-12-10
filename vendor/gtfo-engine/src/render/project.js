// The whole 3D → 2D pipeline for a batch of points, in one tight loop.
//
//   local (x,y,z,1)  ──MVP──▶  clip (X,Y,Z,W)  ──÷W──▶  NDC (-1..1)  ──viewport──▶  pixels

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
export function projectPoints(mvp, src, count, outXY, outDepth, view) {
  const { cx, cy, scale, depthNear, depthFar } = view;
  const invRange = 1 / (depthFar - depthNear);
  for (let i = 0, j = 0; i < count; i++, j += 3) {
    const x = src[j], y = src[j + 1], z = src[j + 2];
    const X = mvp[0] * x + mvp[4] * y + mvp[8] * z + mvp[12];
    const Y = mvp[1] * x + mvp[5] * y + mvp[9] * z + mvp[13];
    const W = mvp[3] * x + mvp[7] * y + mvp[11] * z + mvp[15];
    outXY[i * 2] = cx + (X / W) * scale;
    outXY[i * 2 + 1] = cy - (Y / W) * scale; // canvas y grows downward
    const d = (W - depthNear) * invRange;
    outDepth[i] = d < 0 ? 0 : d > 1 ? 1 : d;
  }
}
