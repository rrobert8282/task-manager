/**
 * Fixed-size ring buffer of numbers. Live samples go in here (never into
 * framework state); a canvas reads it on the next frame.
 */
export class Ring {
  /** @param {number} capacity */
  constructor(capacity) {
    /** @readonly */
    this.capacity = capacity;
    /** @readonly */
    this.data = new Float32Array(capacity);
    /** Total samples ever pushed (so readers can tell new data arrived). */
    this.count = 0;
  }

  /** @param {number} v */
  push(v) {
    this.data[this.count % this.capacity] = v;
    this.count++;
  }

  /** @returns {number} */
  get length() {
    return Math.min(this.count, this.capacity);
  }

  /**
   * i = 0 is the oldest sample still held, length - 1 the newest.
   * @param {number} i
   * @returns {number}
   */
  at(i) {
    const start = this.count - this.length;
    return this.data[(start + i) % this.capacity];
  }

  /** @returns {number} */
  latest() {
    return this.count ? this.data[(this.count - 1) % this.capacity] : 0;
  }

  clear() {
    this.count = 0;
  }
}
