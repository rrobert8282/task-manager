/**
 * @param {readonly Ellipsoid[]} components
 * @param {() => number} rng
 * @param {{ density?: number, jitter?: number, hideBelow?: number }} [options]
 * @returns {{ positions: number[], groups: number[], side: number[] }}
 */
export function sampleEllipsoids(components: readonly Ellipsoid[], rng: () => number, { density, jitter, hideBelow }?: {
    density?: number;
    jitter?: number;
    hideBelow?: number;
}): {
    positions: number[];
    groups: number[];
    side: number[];
};
export type Ellipsoid = {
    /**
     * centre
     */
    c: [number, number, number];
    /**
     * radii
     */
    r: [number, number, number];
    group?: number | ((x: number, y: number, z: number) => number) | undefined;
    side?: number | undefined;
    folds?: number | undefined;
    squash?: number | undefined;
    medial?: number | undefined;
    interior?: boolean | undefined;
    count?: number | undefined;
};
