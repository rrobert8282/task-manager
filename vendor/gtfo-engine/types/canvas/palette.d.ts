/**
 * @param {Element} [el] read the variables as seen by this element
 * @returns {Palette}
 */
export function readPalette(el?: Element): Palette;
/**
 * @typedef {object} Palette
 * @property {string} bg any CSS colour
 * @property {string} fg "r, g, b"
 * @property {string} accent "r, g, b"
 * @property {string} alert "r, g, b"
 */
/** @type {Palette} */
export const FALLBACK_PALETTE: Palette;
export function rgba(rgb: string, a: number): string;
export function ramp(rgb: string, max: number, levels: number): string[];
export const FONT_FAMILY: "\"JetBrains Mono\", \"IBM Plex Mono\", ui-monospace, Menlo, Consolas, monospace";
export function font(px: number, weight?: number): string;
export type Palette = {
    /**
     * any CSS colour
     */
    bg: string;
    /**
     * "r, g, b"
     */
    fg: string;
    /**
     * "r, g, b"
     */
    accent: string;
    /**
     * "r, g, b"
     */
    alert: string;
};
