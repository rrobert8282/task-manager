// Point clouds on the SURFACE of a union of ellipsoids: build organic hollow
// shapes (a brain, a heart, a ship hull…) from a short list of blobs.
//
// A component:
//   c        [x, y, z] centre        r        [rx, ry, rz] radii
//   group    number, or (x, y, z) => number: group id of each point
//   side     -1 / 0 / +1, copied to every point (see nearestEdges)
//   folds    amplitude of fold-like surface ripples (0 = smooth)
//   squash   flattens the lower half (radius multiplier when y < centre)
//   medial   flattens the side facing x = 0 (needs side ±1)
//   interior fill the volume instead of the surface; never hides other points
//   count    exact number of tries (default: area × density)
//
// Points that fall inside another (non-interior) component are dropped: that
// is what keeps the shape hollow.
import { randomUnit } from "../math/random.js";

/**
 * @typedef {object} Ellipsoid
 * @property {[number, number, number]} c centre
 * @property {[number, number, number]} r radii
 * @property {number | ((x: number, y: number, z: number) => number)} [group]
 * @property {number} [side]
 * @property {number} [folds]
 * @property {number} [squash]
 * @property {number} [medial]
 * @property {boolean} [interior]
 * @property {number} [count]
 */

/** @param {Ellipsoid} comp @param {number} dx @param {number} dy @returns {[number, number, number]} */
function radiiToward(comp, dx, dy) {
  let [rx, ry, rz] = comp.r;
  if (comp.squash && dy < 0) ry *= comp.squash;
  if (comp.medial && dx * (comp.side ?? 0) < 0) rx *= comp.medial;
  return [rx, ry, rz];
}

/** < 1 inside, 1 on the surface, > 1 outside. @param {Ellipsoid} comp @param {number} x @param {number} y @param {number} z */
function ellipsoidValue(comp, x, y, z) {
  const lx = x - comp.c[0], ly = y - comp.c[1], lz = z - comp.c[2];
  const [rx, ry, rz] = radiiToward(comp, lx, ly);
  return (lx / rx) ** 2 + (ly / ry) ** 2 + (lz / rz) ** 2;
}

// Knud Thomsen's approximation of ellipsoid surface area, so every component
// gets a point count proportional to its size (even density).
/** @param {[number, number, number]} r */
function ellipsoidArea([a, b, c]) {
  const p = 1.6;
  return 4 * Math.PI * (((a * b) ** p + (a * c) ** p + (b * c) ** p) / 3) ** (1 / p);
}

// Cheap interfering sines: radial ripples that read as folds (gyri/sulci).
/** @param {number} x @param {number} y @param {number} z */
function ripple(x, y, z) {
  return (
    Math.sin(x * 11 + 2 * Math.sin(z * 6)) * Math.cos(y * 9 + 1.7 * Math.sin(x * 5)) +
    0.5 * Math.sin(z * 14 + y * 6)
  );
}

/**
 * @param {readonly Ellipsoid[]} components
 * @param {() => number} rng
 * @param {{ density?: number, jitter?: number, hideBelow?: number }} [options]
 * @returns {{ positions: number[], groups: number[], side: number[] }}
 */
export function sampleEllipsoids(components, rng, { density = 150, jitter = 0.018, hideBelow = 0.96 } = {}) {
  /** @type {number[]} */
  const positions = [], groups = [], side = [];
  const solids = components.filter((c) => !c.interior);

  for (const comp of components) {
    const tries = comp.count ?? Math.round(ellipsoidArea(comp.r) * density);
    const g = comp.group;
    const groupOf = typeof g === "function" ? g : () => g ?? 0;
    for (let a = 0; a < tries; a++) {
      const [ux, uy, uz] = randomUnit(rng);
      const [rx, ry, rz] = radiiToward(comp, ux, uy);
      const k = comp.interior
        ? Math.cbrt(rng()) // fill the volume uniformly
        : 1 + (comp.folds ?? 0) * 0.04 * ripple(ux, uy, uz) + (rng() - 0.5) * jitter;

      const x = comp.c[0] + ux * rx * k;
      const y = comp.c[1] + uy * ry * k;
      const z = comp.c[2] + uz * rz * k;

      if (!comp.interior && solids.some((o) => o !== comp && ellipsoidValue(o, x, y, z) < hideBelow)) continue;

      positions.push(x, y, z);
      groups.push(groupOf(x, y, z));
      side.push(comp.side ?? 0);
    }
  }
  return { positions, groups, side };
}
