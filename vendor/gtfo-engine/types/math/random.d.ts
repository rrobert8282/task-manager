/**
 * Seeded PRNG (mulberry32): same seed, same sequence of 0..1 numbers.
 * @param {number} seed
 * @returns {() => number}
 */
export function mulberry32(seed: number): () => number;
/**
 * Uniform direction on the unit sphere.
 * @param {() => number} rng
 * @returns {[number, number, number]}
 */
export function randomUnit(rng: () => number): [number, number, number];
