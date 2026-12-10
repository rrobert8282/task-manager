/**
 * Fixed-size ring buffer of numbers. Live samples go in here (never into
 * framework state); a canvas reads it on the next frame.
 */
export class Ring {
    /** @param {number} capacity */
    constructor(capacity: number);
    /** @readonly */
    readonly capacity: number;
    /** @readonly */
    readonly data: Float32Array<ArrayBuffer>;
    /** Total samples ever pushed (so readers can tell new data arrived). */
    count: number;
    /** @param {number} v */
    push(v: number): void;
    /** @returns {number} */
    get length(): number;
    /**
     * i = 0 is the oldest sample still held, length - 1 the newest.
     * @param {number} i
     * @returns {number}
     */
    at(i: number): number;
    /** @returns {number} */
    latest(): number;
    clear(): void;
}
