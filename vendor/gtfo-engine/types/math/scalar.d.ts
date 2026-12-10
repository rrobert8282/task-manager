/** @param {number} e0 @param {number} e1 @param {number} x @returns {number} */
export function smoothstep(e0: number, e1: number, x: number): number;
export function clamp(v: number, lo: number, hi: number): number;
export function lerp(a: number, b: number, t: number): number;
export function unlerp(a: number, b: number, v: number): number;
export function easeOutCubic(t: number): number;
export function easeInOutCubic(t: number): number;
export function damp(current: number, target: number, lambda: number, dt: number): number;
